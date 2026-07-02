import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { apiCache } from '@/lib/api-cache';

/**
 * POST /api/user/sync
 *
 * Synchronizes a Supabase Auth user to the custom User table.
 * If the user doesn't exist, creates a User record and a default personal Workspace
 * with the user as the OWNER.
 *
 * Should be called from the frontend after successful signup or login.
 */
export async function POST() {
  try {
    const authUser = await getAuthenticatedUser();

    if (!authUser) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      );
    }

    const cacheKey = `user-${authUser.id}`;
    let user = apiCache.get<any>(cacheKey);

    if (!user) {
      // Check if user already exists in our custom table
      user = await prisma.user.findUnique({
        where: { id: authUser.id },
        include: {
          memberships: {
            include: {
              workspace: true,
            },
          },
        },
      });
      if (user) {
        apiCache.set(cacheKey, user, 30000); // Cache for 30 seconds
      }
    }

    if (!user) {
      // Create the user and a default workspace in a transaction
      user = await prisma.$transaction(async (tx: any) => {
        // 1. Create the User profile
        const newUser = await tx.user.create({
          data: {
            id: authUser.id,
            email: authUser.email!,
            name:
              authUser.user_metadata?.full_name ||
              authUser.user_metadata?.name ||
              null,
          },
        });

        // 2. Create a default personal workspace
        const workspace = await tx.workspace.create({
          data: {
            name: 'My Workspace',
            timezone: 'UTC',
          },
        });

        // 3. Make the user the OWNER of the workspace
        await tx.workspaceMember.create({
          data: {
            workspaceId: workspace.id,
            userId: newUser.id,
            role: 'OWNER',
          },
        });

        // Return user with memberships
        return tx.user.findUnique({
          where: { id: newUser.id },
          include: {
            memberships: {
              include: {
                workspace: true,
              },
            },
          },
        });
      });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user!.id,
        email: user!.email,
        name: user!.name,
        onboarded: user!.onboarded,
        workspaces: user!.memberships.map((m: any) => ({
          id: m.workspace.id,
          name: m.workspace.name,
          role: m.role,
        })),
      },
    });
  } catch (error: any) {
    console.error('[POST /api/user/sync] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
