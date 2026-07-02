import { prisma } from './prisma';
import { Role } from '@prisma/client';
import { apiCache } from './api-cache';

export async function checkWorkspaceRole(
  userId: string,
  workspaceId: string,
  requiredRoles: Role[]
) {
  const cacheKey = `rbac-${userId}-${workspaceId}`;
  let membership = apiCache.get<any>(cacheKey);

  if (!membership) {
    membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
    });
    if (membership) {
      apiCache.set(cacheKey, membership, 30000); // cache for 30 seconds
    }
  }

  if (!membership) {
    return { allowed: false, role: null };
  }

  const roleHierarchy: Record<Role, number> = {
    OWNER: 4,
    ADMIN: 3,
    EDITOR: 2,
    VIEWER: 1,
  };

  const userRoleValue = roleHierarchy[membership.role as Role];
  const isAllowed = requiredRoles.some(
    (reqRole) => userRoleValue >= roleHierarchy[reqRole]
  );

  return { allowed: isAllowed, role: membership.role };
}
