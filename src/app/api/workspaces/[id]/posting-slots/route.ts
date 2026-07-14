import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);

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

    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { timezone: true },
    });

    const dbSlots = await prisma.postingSlot.findMany({
      where: { workspaceId },
      orderBy: [{ dayOfWeek: 'asc' }, { timeOfDay: 'asc' }],
    });

    // Build Record<string, string[]> slots
    const slots: Record<string, string[]> = {
      '0': [], '1': [], '2': [], '3': [], '4': [], '5': [], '6': []
    };

    dbSlots.forEach((slot: any) => {
      const dayKey = String(slot.dayOfWeek);
      try {
        const [hours, minutes] = slot.timeOfDay.split(':');
        const time = dayjs().hour(Number(hours)).minute(Number(minutes));
        slots[dayKey].push(time.format('hh:mm A'));
      } catch (e) {
        console.error('Failed to parse db timeOfDay:', slot.timeOfDay, e);
      }
    });

    return NextResponse.json({ success: true, timezone: workspace?.timezone || 'UTC', slots });
  } catch (error: any) {
    console.error('[GET /api/workspaces/[id]/posting-slots] Error:', error);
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
    const { timezone, slots } = body;

    // 1. Update Workspace timezone
    await prisma.workspace.update({
      where: { id: workspaceId },
      data: { timezone: timezone || 'UTC' },
    });

    // 2. Format new slots for batch creation
    const newSlotsData: { workspaceId: string; dayOfWeek: number; timeOfDay: string }[] = [];

    if (slots && typeof slots === 'object') {
      Object.entries(slots).forEach(([dayStr, timesList]) => {
        const dayOfWeek = Number(dayStr);
        if (isNaN(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) return;

        if (Array.isArray(timesList)) {
          timesList.forEach((timeStr: string) => {
            try {
              const parsed = dayjs('2000-01-01 ' + timeStr, 'YYYY-MM-DD hh:mm A');
              if (parsed.isValid()) {
                newSlotsData.push({
                  workspaceId,
                  dayOfWeek,
                  timeOfDay: parsed.format('HH:mm'),
                });
              }
            } catch (e) {
              console.error('Failed to parse timeStr:', timeStr, e);
            }
          });
        }
      });
    }

    // 3. Batch delete existing and create new slots inside a transaction
    await prisma.$transaction([
      prisma.postingSlot.deleteMany({
        where: { workspaceId },
      }),
      prisma.postingSlot.createMany({
        data: newSlotsData,
      }),
    ]);

    return NextResponse.json({ success: true, message: 'Posting times updated successfully' });
  } catch (error: any) {
    console.error('[POST /api/workspaces/[id]/posting-slots] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
