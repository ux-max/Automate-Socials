import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { landingPageSchema } from '@/lib/validations';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

const defaultTheme = {
  backgroundType: 'color',
  backgroundColor: '#F9FAFB',
  textColor: '#111827',
  buttonColor: '#1F2937',
  buttonTextColor: '#FFFFFF',
  buttonStyle: 'rounded',
  fontFamily: 'Inter'
};

const defaultSocials = {
  instagram: '',
  twitter: '',
  youtube: '',
  facebook: '',
  linkedin: '',
  github: '',
  website: ''
};

const defaultSettings = {
  seoTitle: '',
  seoDescription: ''
};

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

    const landingPages = await prisma.landingPage.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, landingPages });
  } catch (error: any) {
    logger.error(`[LandingPages GET] List pages failed for workspace ${params.id}`, error);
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
    const validation = landingPageSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { title, slug, description, avatarUrl, theme, links, socials, settings, published } = validation.data;

    // Check slug uniqueness
    const existing = await prisma.landingPage.findUnique({
      where: { slug },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Slug already taken', details: { slug: { _errors: ['This URL slug is already in use.'] } } },
        { status: 400 }
      );
    }

    const landingPage = await prisma.landingPage.create({
      data: {
        workspaceId,
        title,
        slug,
        description: description || '',
        avatarUrl: avatarUrl || '',
        theme: theme || defaultTheme,
        links: links || [],
        socials: socials || defaultSocials,
        settings: settings || defaultSettings,
        published: published ?? true,
      },
    });

    logger.info(`[LandingPages POST] Created landing page ${landingPage.id} for workspace ${workspaceId}`);
    return NextResponse.json({ success: true, landingPage }, { status: 201 });
  } catch (error: any) {
    logger.error(`[LandingPages POST] Create page failed for workspace ${params.id}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
