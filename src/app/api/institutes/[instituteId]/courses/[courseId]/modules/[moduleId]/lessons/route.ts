import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";

type RouteContext = {
  params: Promise<{
    instituteId: string;
    courseId: string;
    moduleId: string;
  }>;
};

export async function POST(request: Request, { params }: RouteContext) {
  try {
    // 1. Authenticate user.
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Please log in to continue." },
        { status: 401 },
      );
    }

    const { instituteId, courseId, moduleId } = await params;

    // 2. Check permission.
    const allowed = await hasInstitutePermission(
      session.user.id,
      instituteId,
      "courses.manage",
    );

    if (!allowed) {
      return NextResponse.json(
        { error: "You don't have permission to manage courses." },
        { status: 403 },
      );
    }

    // 3. Verify that the module belongs to this course and institute.
    const module = await prisma.courseModule.findFirst({
      where: {
        id: moduleId,
        courseId,
        course: {
          instituteId,
        },
      },
      select: {
        id: true,
      },
    });

    if (!module) {
      return NextResponse.json(
        { error: "Course module not found." },
        { status: 404 },
      );
    }

    // 4. Validate request data.
    const body = await request.json();

    const title = typeof body.title === "string" ? body.title.trim() : "";

    const content = typeof body.content === "string" ? body.content.trim() : "";

    if (!title || title.length > 160) {
      return NextResponse.json(
        {
          error: "Lesson title is required and must be at most 160 characters.",
        },
        { status: 400 },
      );
    }

    if (content.length > 20000) {
      return NextResponse.json(
        { error: "Lesson content must be at most 20000 characters." },
        { status: 400 },
      );
    }

    // 5. Find the next lesson order.
    const latestLesson = await prisma.courseLesson.aggregate({
      where: {
        moduleId,
      },
      _max: {
        order: true,
      },
    });

    const nextOrder = (latestLesson._max.order ?? 0) + 1;

    // 6. Create the lesson.
    const lesson = await prisma.courseLesson.create({
      data: {
        moduleId,
        title,
        content: content || null,
        order: nextOrder,
      },
    });

    return NextResponse.json(
      {
        message: "Lesson created successfully.",
        lesson,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create course lesson error:", error);

    return NextResponse.json(
      { error: "Unable to create lesson." },
      { status: 500 },
    );
  }
}
