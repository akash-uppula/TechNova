import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

type RouteContext = {
  params: Promise<{
    courseId: string;
    lessonId: string;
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
        { error: "Please log in to continue." },
        { status: 401 },
      );
    }

    const { courseId, lessonId } = await params;

    // 2. Verify active enrollment.
    const enrollment = await prisma.courseEnrollment.findFirst({
      where: {
        courseId,
        status: {
          in: ["ENROLLED", "COMPLETED"],
        },
        membership: {
          userId: session.user.id,
          status: "ACTIVE",
          role: {
            code: "STUDENT",
            scope: "INSTITUTE",
          },
        },
      },
      select: {
        membershipId: true,
      },
    });

    if (!enrollment) {
      return NextResponse.json(
        { error: "You are not enrolled in this course." },
        { status: 403 },
      );
    }

    // 3. Verify that the lesson belongs to this course.
    const lesson = await prisma.courseLesson.findFirst({
      where: {
        id: lessonId,
        module: {
          courseId,
        },
      },
      select: {
        id: true,
      },
    });

    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    // 4. Save lesson completion.
    const progress = await prisma.studentLessonProgress.upsert({
      where: {
        membershipId_lessonId: {
          membershipId: enrollment.membershipId,
          lessonId,
        },
      },
      create: {
        membershipId: enrollment.membershipId,
        lessonId,
        status: "COMPLETED",
        startedAt: new Date(),
        completedAt: new Date(),
      },
      update: {
        status: "COMPLETED",
        completedAt: new Date(),
      },
      select: {
        id: true,
        status: true,
        completedAt: true,
      },
    });

    return NextResponse.json({
      message: "Lesson marked as completed.",
      progress,
    });
  } catch (error) {
    console.error("Complete lesson error:", error);

    return NextResponse.json(
      { error: "Unable to update lesson progress." },
      { status: 500 },
    );
  }
}
