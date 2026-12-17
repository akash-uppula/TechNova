import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";

type RouteContext = {
  params: Promise<{
    instituteId: string;
    courseId: string;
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

    const { instituteId, courseId } = await params;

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

    // 3. Verify that the course belongs to this institute.
    const course = await prisma.course.findFirst({
      where: {
        id: courseId,
        instituteId,
      },
      select: {
        id: true,
      },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    // 4. Validate request data.
    const body = await request.json();

    const title = typeof body.title === "string" ? body.title.trim() : "";

    const description =
      typeof body.description === "string" ? body.description.trim() : "";

    if (!title || title.length > 160) {
      return NextResponse.json(
        {
          error: "Module title is required and must be at most 160 characters.",
        },
        { status: 400 },
      );
    }

    if (description.length > 2000) {
      return NextResponse.json(
        { error: "Description must be at most 2000 characters." },
        { status: 400 },
      );
    }

    // 5. Find the next module order.
    const latestModule = await prisma.courseModule.aggregate({
      where: {
        courseId,
      },
      _max: {
        order: true,
      },
    });

    const nextOrder = (latestModule._max.order ?? 0) + 1;

    // 6. Create the module.
    const module = await prisma.courseModule.create({
      data: {
        courseId,
        title,
        description: description || null,
        order: nextOrder,
      },
    });

    return NextResponse.json(
      {
        message: "Course module created successfully.",
        module,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create course module error:", error);

    return NextResponse.json(
      { error: "Unable to create course module." },
      { status: 500 },
    );
  }
}
