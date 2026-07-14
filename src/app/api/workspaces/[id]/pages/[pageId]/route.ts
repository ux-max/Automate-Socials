import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { landingPageSchema } from '@/lib/validations';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; pageId: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: workspaceId, pageId } = params;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
      'VIEWER',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const landingPage = await prisma.landingPage.findFirst({
      where: { id: pageId, workspaceId },
    });

    if (!landingPage) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, landingPage });
  } catch (error: any) {
    logger.error(`[LandingPage GET] Fetch page ${params.pageId} failed`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string; pageId: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: workspaceId, pageId } = params;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const landingPage = await prisma.landingPage.findFirst({
      where: { id: pageId, workspaceId },
    });

    if (!landingPage) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    const body = await request.json();
    const validation = landingPageSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { title, slug, description, avatarUrl, theme, links, socials, settings, published } = validation.data;

    // Check slug uniqueness if it is being changed
    if (slug !== landingPage.slug) {
      const existing = await prisma.landingPage.findUnique({
        where: { slug },
      });

      if (existing) {
        return NextResponse.json(
          { error: 'Slug already taken', details: { slug: { _errors: ['This URL slug is already in use.'] } } },
          { status: 400 }
        );
      }
    }

    const updatedPage = await prisma.landingPage.update({
      where: { id: pageId },
      data: {
        title,
        slug,
        description: description ?? landingPage.description,
        avatarUrl: avatarUrl ?? landingPage.avatarUrl,
        theme: theme ?? landingPage.theme,
        links: links ?? landingPage.links,
        socials: socials ?? landingPage.socials,
        settings: settings ?? landingPage.settings,
        published: published ?? landingPage.published,
      },
    });

    logger.info(`[LandingPage PATCH] Updated page ${pageId} for workspace ${workspaceId}`);
    return NextResponse.json({ success: true, landingPage: updatedPage });
  } catch (error: any) {
    logger.error(`[LandingPage PATCH] Update page ${params.pageId} failed`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; pageId: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: workspaceId, pageId } = params;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const landingPage = await prisma.landingPage.findFirst({
      where: { id: pageId, workspaceId },
    });

    if (!landingPage) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    await prisma.landingPage.delete({
      where: { id: pageId },
    });

    logger.info(`[LandingPage DELETE] Deleted page ${pageId} from workspace ${workspaceId}`);
    return NextResponse.json({ success: true, message: 'Landing page deleted successfully' });
  } catch (error: any) {
    logger.error(`[LandingPage DELETE] Delete page ${params.pageId} failed`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
