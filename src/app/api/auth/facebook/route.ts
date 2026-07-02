import { NextResponse } from 'next/server';

export async function GET() {
  const clientId = process.env.META_APP_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const redirectUri = `${appUrl.replace(/\/$/, '')}/api/auth/facebook/callback`;
  const state = 'facebook_oauth_state_secure';

  if (!clientId || !redirectUri) {
    console.log('[Facebook OAuth] META_APP_ID missing.');
    return NextResponse.redirect(`${appUrl}/dashboard?error=MissingConfig`);
  }

  const configId = process.env.META_CONFIG_ID;

  let authUrl = '';
  if (configId) {
    // New Facebook Login for Business flow
    authUrl = `https://www.facebook.com/v20.0/dialog/oauth?client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=code&config_id=${configId}&state=${state}`;
  } else {
    // Fallback standard flow
    const scope = 'pages_show_list,pages_read_engagement,pages_manage_posts,pages_manage_engagement,public_profile';
    authUrl = `https://www.facebook.com/v20.0/dialog/oauth?client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=code&scope=${encodeURIComponent(scope)}&state=${state}`;
  }

  return NextResponse.redirect(authUrl);
}
