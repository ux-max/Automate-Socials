import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { productSchema } from '@/lib/validations';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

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

    const products = await prisma.product.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, products });
  } catch (error: any) {
    logger.error(`[Products GET] List products failed for workspace ${params.id}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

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
    const validation = productSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { name, usp, description, imageUrl } = validation.data;

    const product = await prisma.product.create({
      data: {
        workspaceId,
        name,
        usp,
        description,
        imageUrl,
      },
    });

    logger.info(`[Products POST] Created product ${product.id} for workspace ${workspaceId}`);
    return NextResponse.json({ success: true, product }, { status: 201 });
  } catch (error: any) {
    logger.error(`[Products POST] Create product failed for workspace ${params.id}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
