/**
 * Next.js middleware to refresh Supabase session
 * Run on every request to keep user sessions fresh
 */

import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { publicEnv } from '@/lib/env';

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Create a Supabase client in the middleware
  const supabase = createServerClient(
    publicEnv.supabase.url,
    publicEnv.supabase.anonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Refresh user session
  // This will call supabase auth refresh if needed
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error) {
    // User is not authenticated, redirect to login if accessing protected page
    const isAuthPage = request.nextUrl.pathname.startsWith('/auth') ||
                       request.nextUrl.pathname.startsWith('/login') ||
                       request.nextUrl.pathname.startsWith('/register');
    
    if (!isAuthPage) {
      // Don't redirect on public pages
      const isPublicPage = request.nextUrl.pathname.startsWith('/share');
      if (!isPublicPage) {
        return NextResponse.redirect(new URL('/login', request.url));
      }
    }
  }

  return response;
}

export async function middleware(request: NextRequest) {
  // Call updateSession to refresh user session on every request
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.gif|.*\\.svg).*)',
  ],
};
