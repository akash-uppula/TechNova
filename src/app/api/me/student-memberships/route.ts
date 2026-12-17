import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    // 1. Check authentication.
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Please log in to continue." },
        { status: 401 },
      );
    }

    // 2. Retrieve the current user's active student memberships.
    const memberships = await prisma.instituteMembership.findMany({
      where: {
        userId: session.user.id,
        status: "ACTIVE",
        role: {
          code: "STUDENT",
          scope: "INSTITUTE",
        },
      },
      select: {
        id: true,
        branchId: true,
        status: true,
        role: {
          select: {
            code: true,
            scope: true,
          },
        },
        institute: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    console.log("STUDENT COURSE DIAGNOSTICS", {
      loggedInUserId: session.user.id,
      membershipCount: memberships.length,
      memberships: memberships.map((membership) => ({
        status: membership.status,
        roleCode: membership.role.code,
        roleScope: membership.role.scope,
        instituteName: membership.institute.name,
      })),
    });

    return NextResponse.json({
      memberships,
      total: memberships.length,
    });
  } catch (error) {
    console.error("Student memberships API error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve student memberships." },
      { status: 500 },
    );
  }
}
