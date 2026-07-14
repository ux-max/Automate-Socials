import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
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

    const pageExists = await prisma.landingPage.findFirst({
      where: { id: pageId, workspaceId }
    });

    if (!pageExists) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    // Today's start boundary
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Total visits counter
    const totalVisits = await prisma.landingPageVisit.count({
      where: { landingPageId: pageId }
    });

    // Today's visits counter
    const todayVisits = await prisma.landingPageVisit.count({
      where: {
        landingPageId: pageId,
        visitedAt: {
          gte: startOfToday
        }
      }
    });

    // Fetch visits from the last 7 days (including today)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const visits = await prisma.landingPageVisit.findMany({
      where: {
        landingPageId: pageId,
        visitedAt: {
          gte: sevenDaysAgo
        }
      },
      orderBy: {
        visitedAt: 'asc'
      }
    });

    // Pre-populate days in map to display 0s for inactive days
    const chartDataMap: { [dateStr: string]: number } = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      chartDataMap[label] = 0;
    }

    // Populate actual visit counts
    visits.forEach((v: { visitedAt: Date }) => {
      const label = new Date(v.visitedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (chartDataMap[label] !== undefined) {
        chartDataMap[label]++;
      }
    });

    // Convert map to chronological sorted array
    const chartData = Object.keys(chartDataMap).reverse().map(date => ({
      date,
      visits: chartDataMap[date]
    }));

    return NextResponse.json({
      success: true,
      totalVisits,
      todayVisits,
      chartData
    });
  } catch (error: any) {
    logger.error(`[LandingPage Analytics GET] Fetch page ${params.pageId} failed`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
