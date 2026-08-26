import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const AUTH_COOKIE_NAME = 'placement_ai_session';

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET || 'placement_ai_default_development_secret_key_32bytes_long!';
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  let session: { userId: string; email: string; role: 'OFFICER' | 'STUDENT'; name: string } | null = null;

  if (token) {
    try {
      const { payload } = await jwtVerify(token, getSecretKey(), {
        algorithms: ['HS256'],
      });
      session = {
        userId: payload.userId as string,
        email: payload.email as string,
        role: payload.role as 'OFFICER' | 'STUDENT',
        name: payload.name as string,
      };
    } catch {
      session = null;
    }
  }

  // If user is accessing login page and is already logged in, redirect to their role's dashboard
  if (pathname === '/login' || pathname === '/') {
    if (session) {
      if (session.role === 'OFFICER') {
        return NextResponse.redirect(new URL('/officer', request.url));
      }
      if (session.role === 'STUDENT') {
        return NextResponse.redirect(new URL('/student', request.url));
      }
    }
    if (pathname === '/') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return NextResponse.next();
  }

  // Officer route protection
  if (pathname.startsWith('/officer')) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (session.role !== 'OFFICER') {
      // Unauthorized role accessing officer routes -> redirect to student dashboard
      return NextResponse.redirect(new URL('/student', request.url));
    }

    return NextResponse.next();
  }

  // Student route protection
  if (pathname.startsWith('/student')) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (session.role !== 'STUDENT') {
      // Unauthorized role accessing student routes -> redirect to officer dashboard
      return NextResponse.redirect(new URL('/officer', request.url));
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/login',
    '/officer/:path*',
    '/student/:path*',
  ],
};
