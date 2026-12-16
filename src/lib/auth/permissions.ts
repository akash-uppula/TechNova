import { prisma } from "@/lib/db/prisma";

/**
 * Checks whether a user has a platform-level permission.
 * Platform roles are assigned through UserRole.
 */
export async function hasPlatformPermission(
  userId: string,
  permissionCode: string,
): Promise<boolean> {
  const assignment = await prisma.userRole.findFirst({
    where: {
      userId,
      role: {
        scope: "PLATFORM",
        permissions: {
          some: {
            permission: {
              code: permissionCode,
            },
          },
        },
      },
    },
    select: {
      userId: true,
      roleId: true,
    },
  });

  return assignment !== null;
}

/**
 * Checks whether a user has a permission within
 * one specific institute through an active membership.
 */
export async function hasInstitutePermission(
  userId: string,
  instituteId: string,
  permissionCode: string,
): Promise<boolean> {
  const membership = await prisma.instituteMembership.findFirst({
    where: {
      userId,
      instituteId,
      status: "ACTIVE",
      role: {
        scope: "INSTITUTE",
        permissions: {
          some: {
            permission: {
              code: permissionCode,
            },
          },
        },
      },
    },
    select: {
      id: true,
    },
  });

  return membership !== null;
}
