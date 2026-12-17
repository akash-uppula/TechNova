import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

type RouteContext = {
  params: Promise<{
    instituteId: string;
    courseId: string;
  }>;
};

export async function POST(_request: Request, { params }: RouteContext) {
  try {
    // 1. Authenticate the student.
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Please log in to enroll." },
        { status: 401 },
      );
    }

    const { instituteId, courseId } = await params;

    // 2. Find the student's active membership.
    const membership = await prisma.instituteMembership.findFirst({
      where: {
        userId: session.user.id,
        instituteId,
        status: "ACTIVE",
        role: {
          code: "STUDENT",
          scope: "INSTITUTE",
        },
      },
      select: {
        id: true,
        branchId: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "You are not an active student of this institute." },
        { status: 403 },
      );
    }

    // 3. Verify the course belongs to this institute and is published.
    const course = await prisma.course.findFirst({
      where: {
        id: courseId,
        instituteId,
        status: "PUBLISHED",
      },
      select: {
        id: true,
        title: true,
        branchId: true,
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: "Published course not found." },
        { status: 404 },
      );
    }

    // 4. Check branch eligibility.
    if (course.branchId !== null && course.branchId !== membership.branchId) {
      return NextResponse.json(
        { error: "This course is not available to your branch." },
        { status: 403 },
      );
    }

    // 5. Create enrollment.
    const enrollment = await prisma.courseEnrollment.create({
      data: {
        courseId: course.id,
        membershipId: membership.id,
        status: "ENROLLED",
      },
      select: {
        id: true,
        status: true,
        enrolledAt: true,
        course: {
          select: {
            id: true,
            title: true,
            code: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Course enrollment successful.",
        enrollment,
      },
      { status: 201 },
    );
  } catch (error) {
    // 6. Handle duplicate enrollment.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "You are already enrolled in this course." },
        { status: 409 },
      );
    }

    console.error("Course enrollment error:", error);

    return NextResponse.json(
      { error: "Unable to enroll in this course." },
      { status: 500 },
    );
  }
}
