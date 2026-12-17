import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";

export async function PATCH(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{
      instituteId: string;
      courseId: string;
    }>;
  },
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json({ error: "Please log in." }, { status: 401 });
    }

    const { instituteId, courseId } = await params;

    const allowed = await hasInstitutePermission(
      session.user.id,
      instituteId,
      "courses.manage",
    );

    if (!allowed) {
      return NextResponse.json(
        { error: "You cannot manage courses in this institute." },
        { status: 403 },
      );
    }

    const course = await prisma.course.findFirst({
      where: {
        id: courseId,
        instituteId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    if (course.status !== "DRAFT") {
      return NextResponse.json(
        { error: "Only draft courses can be published." },
        { status: 400 },
      );
    }

    const updatedCourse = await prisma.course.update({
      where: { id: courseId },
      data: { status: "PUBLISHED" },
      select: {
        id: true,
        title: true,
        code: true,
        status: true,
      },
    });

    return NextResponse.json({
      message: "Course published successfully.",
      course: updatedCourse,
    });
  } catch (error) {
    console.error("Course publishing error:", error);

    return NextResponse.json(
      { error: "Unable to publish course." },
      { status: 500 },
    );
  }
}
