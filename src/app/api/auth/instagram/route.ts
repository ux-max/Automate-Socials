import { NextResponse } from 'next/server';

export async function GET() {
  const clientId = process.env.META_APP_ID;
  const redirectUri = process.env.META_REDIRECT_URI;
  const state = 'instagram_oauth_state_secure';

  // Developer Bypass Mode
  if (!clientId || !redirectUri) {
    console.log('[Instagram OAuth] META_APP_ID or META_REDIRECT_URI is missing. Initiating Developer Bypass Mode.');
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return NextResponse.redirect(`${appUrl}/api/auth/instagram/callback?code=mock_bypass_code&state=${state}`);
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
    const scope = 'instagram_basic,instagram_manage_comments,instagram_content_publish,pages_show_list,pages_read_engagement';
    authUrl = `https://www.facebook.com/v20.0/dialog/oauth?client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=code&scope=${encodeURIComponent(scope)}&state=${state}`;
  }

  return NextResponse.redirect(authUrl);
}
