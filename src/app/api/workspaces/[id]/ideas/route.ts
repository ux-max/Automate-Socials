import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { ideaSchema } from '@/lib/validations';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

// GET: Fetch all columns, ideas, and tags for the workspace. Auto-seed defaults if empty.
export async function GET(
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
      'VIEWER',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 1. Fetch columns. If empty, auto-seed defaults.
    let columns = await prisma.ideaColumn.findMany({
      where: { workspaceId },
      orderBy: { position: 'asc' },
    });

    if (columns.length === 0) {
      logger.info(`[Ideas GET] Seeding default columns for workspace ${workspaceId}`);
      await prisma.ideaColumn.createMany({
        data: [
          { workspaceId, title: 'New Ideas', color: 'bg-gray-100', position: 0, updatedAt: new Date() },
          { workspaceId, title: 'In Progress', color: 'bg-blue-50', position: 1, updatedAt: new Date() },
          { workspaceId, title: 'Ready for Composer', color: 'bg-green-50', position: 2, updatedAt: new Date() },
        ],
      });
      columns = await prisma.ideaColumn.findMany({
        where: { workspaceId },
        orderBy: { position: 'asc' },
      });
    }

    // 2. Fetch tags. If empty, auto-seed defaults.
    let tags = await prisma.ideaTag.findMany({
      where: { workspaceId },
    });

    if (tags.length === 0) {
      logger.info(`[Ideas GET] Seeding default tags for workspace ${workspaceId}`);
      await prisma.ideaTag.createMany({
        data: [
          { workspaceId, name: 'Promotion', color: '#5CBB7A' },
          { workspaceId, name: 'Educational', color: '#0A66C2' },
          { workspaceId, name: 'Hiring', color: '#E1306C' },
        ],
      });
      tags = await prisma.ideaTag.findMany({
        where: { workspaceId },
      });
    }

    // 3. Fetch ideas.
    const ideas = await prisma.idea.findMany({
      where: { workspaceId },
      orderBy: { position: 'asc' },
    });

    return NextResponse.json({
      success: true,
      columns,
      tags,
      ideas,
    });
  } catch (error: any) {
    logger.error(`[Ideas GET] Fetch ideas board failed for workspace ${params.id}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// POST: Add a new idea card.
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
      return NextResponse.json({ error: 'Column not found in workspace' }, { status: 404 });
    }

    // Get max position in this column to place at the end
    const lastIdea = await prisma.idea.findFirst({
      where: { columnId },
      orderBy: { position: 'desc' },
    });
    const position = lastIdea ? lastIdea.position + 1 : 0;

    const idea = await prisma.idea.create({
      data: {
        workspaceId,
        columnId,
        text,
        type,
        tags,
        imageUrl: imageUrl || null,
        position,
      },
    });

    logger.info(`[Ideas POST] Created idea card ${idea.id} in column ${columnId} for workspace ${workspaceId}`);
    return NextResponse.json({ success: true, idea }, { status: 201 });
  } catch (error: any) {
    logger.error(`[Ideas POST] Create idea failed for workspace ${params.id}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
