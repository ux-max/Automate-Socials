import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { ideaSchema } from '@/lib/validations';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

// PUT: Update an idea details (text, type, tags, imageUrl, columnId)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string, ideaId: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: workspaceId, ideaId } = params;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Verify idea exists and belongs to workspace
    const existingIdea = await prisma.idea.findFirst({
      where: { id: ideaId, workspaceId },
    });

    if (!existingIdea) {
      return NextResponse.json({ error: 'Idea not found' }, { status: 404 });
    }

    const body = await request.json();
    const validation = ideaSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { text, columnId, type, tags, imageUrl } = validation.data;

    // Verify column exists in workspace
    const column = await prisma.ideaColumn.findFirst({
      where: { id: columnId, workspaceId },
    });

    if (!column) {
      return NextResponse.json({ error: 'Target column not found in workspace' }, { status: 404 });
    }

    const updatedIdea = await prisma.idea.update({
      where: { id: ideaId },
      data: {
        text,
        columnId,
        type,
        tags,
        imageUrl: imageUrl === '' ? null : imageUrl,
      },
    });

    logger.info(`[Ideas PUT] Updated idea ${ideaId} for workspace ${workspaceId}`);
    return NextResponse.json({ success: true, idea: updatedIdea });
  } catch (error: any) {
    logger.error(`[Ideas PUT] Update idea failed for workspace ${params.id}, idea ${params.ideaId}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// DELETE: Delete an idea card
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string, ideaId: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: workspaceId, ideaId } = params;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Verify idea exists and belongs to workspace
    const existingIdea = await prisma.idea.findFirst({
      where: { id: ideaId, workspaceId },
    });

    if (!existingIdea) {
      return NextResponse.json({ error: 'Idea not found' }, { status: 404 });
    }

    await prisma.idea.delete({
      where: { id: ideaId },
    });

    logger.info(`[Ideas DELETE] Deleted idea ${ideaId} from workspace ${workspaceId}`);
    return NextResponse.json({ success: true, message: 'Idea deleted successfully' });
  } catch (error: any) {
    logger.error(`[Ideas DELETE] Delete idea failed for workspace ${params.id}, idea ${params.ideaId}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
