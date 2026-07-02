import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { replyToInstagramComment } from '@/lib/instagram-comments';
import { replyToFacebookComment } from '@/lib/facebook';
import { commentReplySchema } from '@/lib/validations';

export async function POST(
  request: Request,
  { params }: { params: { id: string; commentId: string } }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validation = commentReplySchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }
    const { text } = validation.data;

    // Verify workspace access
    const workspaceId = params.id;
    const workspace = await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        members: { some: { userId: user.id } }
      }
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    // Find the comment in the database
    const comment = await prisma.comment.findUnique({
      where: { id: params.commentId },
      include: { channel: true }
    });

    if (!comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    // Support Instagram and Facebook
    if (comment.channel.platform !== 'instagram' && comment.channel.platform !== 'facebook') {
      return NextResponse.json({ error: 'Replying is only supported for Instagram and Facebook' }, { status: 400 });
    }

    let externalReplyId = '';

    if (comment.channel.platform === 'instagram') {
      // Post reply to Instagram
      const result = await replyToInstagramComment(
        comment.externalCommentId,
        text,
        comment.channel.accessToken
      );

      if (!result || !result.id) {
        return NextResponse.json({ error: 'Failed to post reply to Instagram' }, { status: 500 });
      }
      externalReplyId = result.id;
    } else if (comment.channel.platform === 'facebook') {
      // Post reply to Facebook
      const result = await replyToFacebookComment(
        comment.externalCommentId,
        comment.channel.accessToken,
        text
      );

      if (!result || !result.id) {
        return NextResponse.json({ error: 'Failed to post reply to Facebook' }, { status: 500 });
      }
      externalReplyId = result.id;
    }

    // Save reply to database
    const reply = await prisma.commentReply.create({
      data: {
        commentId: comment.id,
        text: text,
        externalReplyId: externalReplyId,
      }
    });

    return NextResponse.json({ success: true, reply });
  } catch (error: any) {
    console.error(`[POST /api/workspaces/[id]/comments/[commentId]/reply] Error:`, error);
    return NextResponse.json(
      { error: 'Failed to post reply', details: error.message },
      { status: 500 }
    );
  }
}
