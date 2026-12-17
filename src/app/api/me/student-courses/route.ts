import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json({ error: "Please log in." }, { status: 401 });
    }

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
        institute: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const results = await Promise.all(
      memberships.map(async (membership) => {
        const courses = await prisma.course.findMany({
          where: {
            instituteId: membership.institute.id,
            status: "PUBLISHED",
            OR: [
              { branchId: null },
              ...(membership.branchId
                ? [{ branchId: membership.branchId }]
                : []),
            ],
          },
          select: {
            id: true,
            title: true,
            code: true,
            description: true,
            branch: {
              select: {
                name: true,
              },
            },
            enrollments: {
              where: {
                membershipId: membership.id,
              },
              select: {
                id: true,
                status: true,
                enrolledAt: true,
              },
              take: 1,
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        });

        return {
          membershipId: membership.id,
          institute: membership.institute,
          courses: courses.map((course) => ({
            id: course.id,
            title: course.title,
            code: course.code,
            description: course.description,
            branch: course.branch,
            enrollment: course.enrollments[0] ?? null,
          })),
        };
      }),
    );

    return NextResponse.json({
      institutes: results,
    });
  } catch (error) {
    console.error("Student course catalogue error:", error);

    return NextResponse.json(
      { error: "Unable to load available courses." },
      { status: 500 },
    );
  }
}
