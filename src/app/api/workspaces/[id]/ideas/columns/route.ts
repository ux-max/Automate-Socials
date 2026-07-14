import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { ideaColumnSchema } from '@/lib/validations';
import { logger } from '@/lib/logger';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

// POST: Add a new column group
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspaceId = params.id;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validation = ideaColumnSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { title, color } = validation.data;

    // Get max position to append to the end of groups
    const lastCol = await prisma.ideaColumn.findFirst({
      where: { workspaceId },
      orderBy: { position: 'desc' },
    });
    const position = lastCol ? lastCol.position + 1 : 0;

    const column = await prisma.ideaColumn.create({
      data: {
        workspaceId,
        title,
        color: color || 'bg-gray-100',
        position,
      },
    });

    logger.info(`[Columns POST] Created column ${column.id} for workspace ${workspaceId}`);
    return NextResponse.json({ success: true, column }, { status: 201 });
  } catch (error: any) {
    logger.error(`[Columns POST] Create column failed for workspace ${params.id}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// PUT: Bulk reorder column groups
const reorderColumnsSchema = z.object({
  columns: z.array(z.object({
    id: z.string().uuid(),
    position: z.number().int().nonnegative(),
  })),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspaceId = params.id;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validation = reorderColumnsSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { columns } = validation.data;

    // Perform bulk updates in transaction
    await prisma.$transaction(
      columns.map((col) =>
        prisma.ideaColumn.update({
          where: { id: col.id, workspaceId },
          data: { position: col.position },
        })
      )
    );

    logger.info(`[Columns PUT] Bulk reordered columns for workspace ${workspaceId}`);
    return NextResponse.json({ success: true, message: 'Columns reordered successfully' });
  } catch (error: any) {
    logger.error(`[Columns PUT] Reorder columns failed for workspace ${params.id}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
