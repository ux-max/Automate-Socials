import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  if (process.env.NODE_ENV === 'production') {
    return new NextResponse('Not Found', { status: 404 });
  }

  const channel = await prisma.socialChannel.findFirst({
    where: { platform: 'google' }
  });
  
  if (!channel) {
    return NextResponse.json({ error: "No Google channel found." });
  }
  
  let accessToken = channel.accessToken;
  try {
    const parsed = JSON.parse(accessToken);
    accessToken = parsed.access_token || accessToken;
  } catch(e) {}
  
  try {
    const accRes = await fetch('https://mybusinessbusinessinformation.googleapis.com/v1/accounts', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    
    const accData = await accRes.json();
    return NextResponse.json({ status: accRes.status, data: accData });
  } catch (err: any) {
    return NextResponse.json({ error: err.message });
  }
}
