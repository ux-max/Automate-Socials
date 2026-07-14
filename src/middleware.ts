import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isRateLimited } from './lib/rate-limit';

export async function middleware(request: NextRequest) {
  const url = new URL(request.url);
  const path = url.pathname;

  // 1. Gating Debug Routes in Production
  if (path.startsWith('/api/debug')) {
    if (process.env.NODE_ENV === 'production') {
      return new NextResponse(JSON.stringify({ error: 'Not Found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  // 2. Cron Endpoint Protection
  if (path.startsWith('/api/cron')) {
    const cronSecret = process.env.CRON_SECRET || 'dev-cron-secret-123';
    const authHeader = request.headers.get('Authorization');
    const xCronSecret = request.headers.get('x-cron-secret');
    const querySecret = url.searchParams.get('secret');

    const hasValidSecret = 
      (authHeader && authHeader === `Bearer ${cronSecret}`) ||
      (xCronSecret && xCronSecret === cronSecret) ||
      (querySecret && querySecret === cronSecret);

    if (!hasValidSecret) {
      return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  // Initialize NextResponse
  let supabaseResponse = NextResponse.next({
    request,
  });

  // Security Headers Helper
  const setSecurityHeaders = (res: NextResponse) => {
    res.headers.set('X-Frame-Options', 'SAMEORIGIN');
    res.headers.set('X-Content-Type-Options', 'nosniff');
    res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    );
    res.headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; connect-src 'self' https:; frame-src 'self' https://*.canva.com https://*.canva-apps.com https://docs.google.com https://*.google.com;"
    );
  };

  setSecurityHeaders(supabaseResponse);

  // Initialize Supabase Client
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseAnonKey) {
    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            supabaseResponse = NextResponse.next({
              request,
            });
            setSecurityHeaders(supabaseResponse);
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    // Get current user session and refresh cookie if necessary
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // 3. Auth Guard Protection
    const isPublicPath =
      path === '/' ||
      path === '/login' ||
      path === '/register' ||
      path.startsWith('/p/') ||
      path.startsWith('/api/auth') ||
      path.startsWith('/_next') ||
      path === '/favicon.ico';

    if (!user && !isPublicPath) {
      if (path.startsWith('/api/')) {
        return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/login';
      redirectUrl.searchParams.set('redirectedFrom', path);
      return NextResponse.redirect(redirectUrl);
    }

    // Redirect authenticated users trying to access login/register to dashboard
    if (user && (path === '/login' || path === '/register')) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/dashboard';
      return NextResponse.redirect(redirectUrl);
    }

    // 4. Rate Limiting for API endpoints (bypass webhooks and auth callbacks)
    if (
      path.startsWith('/api/') &&
      !path.startsWith('/api/posts/publish-worker') &&
      !path.startsWith('/api/auth')
    ) {
      const rateLimitKey = user
        ? user.id
        : request.ip || request.headers.get('x-forwarded-for') || 'anonymous_ip';

      const isWriteRequest = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method);
      const limitType = isWriteRequest ? 'write' : 'read';

      try {
        const { success, remaining, reset } = await isRateLimited(rateLimitKey, limitType);

        if (!success) {
          const rateLimitResponse = new NextResponse(
            JSON.stringify({
              error: 'Too Many Requests',
              message: 'Rate limit exceeded. Please try again later.',
            }),
            {
              status: 429,
              headers: {
                'Content-Type': 'application/json',
                'X-RateLimit-Limit': isWriteRequest ? '10' : '60',
                'X-RateLimit-Remaining': String(remaining),
                'X-RateLimit-Reset': String(reset),
              },
            }
          );
          setSecurityHeaders(rateLimitResponse);
          return rateLimitResponse;
        }

        // Add rate limit headers to response
        supabaseResponse.headers.set('X-RateLimit-Limit', isWriteRequest ? '10' : '60');
        supabaseResponse.headers.set('X-RateLimit-Remaining', String(remaining));
        supabaseResponse.headers.set('X-RateLimit-Reset', String(reset));
      } catch (err) {
        console.error('[Middleware Rate Limit Error]:', err);
      }
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
