import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { logger } from '@/lib/logger';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const cardReorderSchema = z.object({
  ideaId: z.string().uuid(),
  targetColumnId: z.string().uuid(),
  newPosition: z.number().int().nonnegative(),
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
    const validation = cardReorderSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { ideaId, targetColumnId, newPosition } = validation.data;

    // Verify idea and column exist in workspace
    const idea = await prisma.idea.findFirst({
      where: { id: ideaId, workspaceId },
    });

    const targetColumn = await prisma.ideaColumn.findFirst({
      where: { id: targetColumnId, workspaceId },
    });

    if (!idea || !targetColumn) {
      return NextResponse.json({ error: 'Idea or Column not found' }, { status: 404 });
    }

    // Retrieve all other ideas in the target column sorted by position
    const targetIdeas = await prisma.idea.findMany({
      where: { columnId: targetColumnId, NOT: { id: ideaId } },
      orderBy: { position: 'asc' },
    });

    // Splice in the moved idea at the target index position
    const orderedIdeas = [...targetIdeas];
    orderedIdeas.splice(newPosition, 0, idea);

    // Save positions in transaction
    await prisma.$transaction([
      // First update the dragged idea's columnId
      prisma.idea.update({
        where: { id: ideaId },
        data: { columnId: targetColumnId },
      }),
      // Re-assign all positions
      ...orderedIdeas.map((card, index) =>
        prisma.idea.update({
          where: { id: card.id },
          data: { position: index },
        })
      )
    ]);

    logger.info(`[Ideas Reorder] Successfully reordered idea ${ideaId} in column ${targetColumnId}`);
    return NextResponse.json({ success: true, message: 'Card reordered successfully' });
  } catch (error: any) {
    logger.error(`[Ideas Reorder] Reorder card failed for workspace ${params.id}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
