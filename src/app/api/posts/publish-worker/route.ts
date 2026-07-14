import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Receiver } from '@upstash/qstash';
import { publishToLinkedIn } from '@/lib/linkedin';
import { publishToInstagram } from '@/lib/instagram';
import { publishGooglePost } from '@/lib/google-business';
import { publishToFacebookPage } from '@/lib/facebook';

const receiver = new Receiver({
  currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY || '',
  nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY || '',
});

export async function POST(request: Request) {
  let rawBody = '';
  try {
    rawBody = await request.text();
    const signature = request.headers.get('upstash-signature') || '';

    // Verify QStash signature in production, fallback to bypass in development
    if (signature) {
      const isValid = await receiver.verify({
        signature,
        body: rawBody,
      }).catch(err => {
        console.error('[Worker] QStash signature verification failed:', err);
        return false;
      });

      if (!isValid) {
        return new Response('Invalid signature', { status: 401 });
      }
    } else {
      if (process.env.NODE_ENV === 'production') {
        return new Response('Missing signature header in production', { status: 401 });
      }
    }

    const { postId } = JSON.parse(rawBody);
    if (!postId) {
      return NextResponse.json({ error: 'Missing postId' }, { status: 400 });
    }

    console.log(`[Worker] Started publishing post: ${postId}`);

    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        workspace: {
          include: {
            channels: true,
          },
        },
      },
    });

    if (!post) {
      console.error(`[Worker] Post ${postId} not found`);
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    // Only publish if in PENDING, SCHEDULED or FAILED states
    if (
      post.status !== 'PENDING' &&
      post.status !== 'SCHEDULED' &&
      post.status !== 'FAILED'
    ) {
      console.warn(`[Worker] Post ${postId} is not in a publishable state: ${post.status}`);
      return NextResponse.json({ error: 'Post is not in a publishable state' }, { status: 400 });
    }

    const channels = post.workspace.channels.filter((ch: any) =>
      post.channelIds.includes(ch.id)
    );

    if (channels.length === 0) {
      const errorMsg = 'No connected channels found to publish this post.';
      console.error(`[Worker] ${errorMsg}`);
      await prisma.post.update({
        where: { id: postId },
        data: {
          status: 'FAILED',
          errorLog: errorMsg,
        },
      });
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    // Set post status to PENDING while publishing runs (in case it was SCHEDULED/FAILED)
    if (post.status !== 'PENDING') {
      await prisma.post.update({
        where: { id: postId },
        data: { status: 'PENDING' },
      });
    }

    const results: Record<string, string> = {};
    const errors: string[] = [];

    for (const channel of channels) {
      try {
        if (channel.platform === 'linkedin') {
          const result = await publishToLinkedIn(
            channel.accessToken,
            channel.platformId,
            post.text || '',
            post.mediaUrls
          );
          if (result.success && result.externalPostId) {
            results['linkedin'] = result.externalPostId;
          } else {
            errors.push(`LinkedIn: ${result.error || 'Unknown error'}`);
          }
        } else if (channel.platform === 'instagram') {
          const result = await publishToInstagram(
            channel.accessToken,
            channel.platformId,
            post.text || '',
            post.mediaUrls,
            (post.instagramType as any) || 'post'
          );
          if (result.success && result.externalPostId) {
            results['instagram'] = result.externalPostId;
          } else {
            errors.push(`Instagram: ${result.error || 'Unknown error'}`);
          }
        } else if (channel.platform === 'google') {
          const result = await publishGooglePost(
            channel.platformId,
            {
              summary: post.text || '',
              topicType: (post.googlePostType as any) || 'STANDARD',
              mediaUrls: post.mediaUrls,
              offer: post.googleOffer ? (post.googleOffer as any) : undefined,
              event: post.googleEvent ? (post.googleEvent as any) : undefined,
              cta: post.googleCta ? (post.googleCta as any) : undefined,
            },
            channel.accessToken
          );
          if (result && result.name) {
            results['google'] = result.name;
          } else {
            errors.push(`Google: Unknown error`);
          }
        } else if (channel.platform === 'facebook') {
          const result = await publishToFacebookPage(
            channel.platformId,
            channel.accessToken,
            post.text || '',
            post.mediaUrls,
            (post.instagramType as any) || 'post'
          );
          if (result.success && result.externalPostId) {
            results['facebook'] = result.externalPostId;
          } else {
            errors.push(`Facebook: ${result.error || 'Unknown error'}`);
          }
        }
      } catch (err: any) {
        console.error(`[Worker] Platform ${channel.platform} publish failed:`, err);
        errors.push(`${channel.platform}: ${err.message || 'Error occurred'}`);
      }
    }

    const hasSuccess = Object.keys(results).length > 0;
    const hasFailure = errors.length > 0;

    if (!hasSuccess) {
      const errorLogMsg = errors.join(' | ');
      await prisma.post.update({
        where: { id: postId },
        data: {
          status: 'FAILED',
          errorLog: errorLogMsg,
        },
      });
      console.log(`[Worker] Post ${postId} publishing failed entirely.`);
      return NextResponse.json({ success: false, error: errorLogMsg });
    }

    // Success (fully or partially published)
    await prisma.post.update({
      where: { id: postId },
      data: {
        status: 'PUBLISHED',
        publishedAt: new Date(),
        externalPostId: JSON.stringify(results),
        errorLog: hasFailure ? errors.join(' | ') : null,
      },
    });

    console.log(`[Worker] Post ${postId} successfully published.`);
    return NextResponse.json({ success: true, results });

  } catch (error: any) {
    console.error('[Worker] Fatal execution error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
