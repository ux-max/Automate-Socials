import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { ideaColumnSchema } from '@/lib/validations';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

// PUT: Rename or update a column group
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string, columnId: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: workspaceId, columnId } = params;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Verify column exists and belongs to workspace
    const existingCol = await prisma.ideaColumn.findFirst({
      where: { id: columnId, workspaceId },
    });

    if (!existingCol) {
      return NextResponse.json({ error: 'Column not found' }, { status: 404 });
    }

    const body = await request.json();
    const validation = ideaColumnSchema.partial().safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { title, color } = validation.data;

    const updatedCol = await prisma.ideaColumn.update({
      where: { id: columnId },
      data: {
        title: title || undefined,
        color: color || undefined,
      },
    });

    logger.info(`[Columns PUT/PATCH] Updated column ${columnId} for workspace ${workspaceId}`);
    return NextResponse.json({ success: true, column: updatedCol });
  } catch (error: any) {
    logger.error(`[Columns PUT] Update column failed for workspace ${params.id}, column ${params.columnId}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// DELETE: Delete a column group and all its ideas (cascade)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string, columnId: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: workspaceId, columnId } = params;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Verify column exists and belongs to workspace
    const existingCol = await prisma.ideaColumn.findFirst({
      where: { id: columnId, workspaceId },
    });

    if (!existingCol) {
      return NextResponse.json({ error: 'Column not found' }, { status: 404 });
    }

    await prisma.ideaColumn.delete({
      where: { id: columnId },
    });

    logger.info(`[Columns DELETE] Deleted column ${columnId} and cascaded ideas from workspace ${workspaceId}`);
    return NextResponse.json({ success: true, message: 'Column deleted successfully' });
  } catch (error: any) {
    logger.error(`[Columns DELETE] Delete column failed for workspace ${params.id}, column ${params.columnId}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
