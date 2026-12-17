import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";

type RouteContext = {
  params: Promise<{ instituteId: string }>;
};

// GET: List courses belonging to an institute.
export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json({ error: "Please log in." }, { status: 401 });
    }

    const { instituteId } = await params;

    const allowed = await hasInstitutePermission(
      session.user.id,
      instituteId,
      "institutes.read",
    );

    if (!allowed) {
      return NextResponse.json(
        { error: "You do not have permission to view this institute." },
        { status: 403 },
      );
    }

    const courses = await prisma.course.findMany({
      where: { instituteId },
      select: {
        id: true,
        title: true,
        code: true,
        description: true,
        status: true,
        createdAt: true,
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ courses });
  } catch (error) {
    console.error("Course listing error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve courses." },
      { status: 500 },
    );
  }
}

// POST: Create a course.
export async function POST(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json({ error: "Please log in." }, { status: 401 });
    }

    const { instituteId } = await params;

    const allowed = await hasInstitutePermission(
      session.user.id,
      instituteId,
      "courses.manage",
    );

    if (!allowed) {
      return NextResponse.json(
        { error: "You do not have permission to create courses." },
        { status: 403 },
      );
    }

    const body = await request.json();

    const title = typeof body.title === "string" ? body.title.trim() : "";

    const code =
      typeof body.code === "string" ? body.code.trim().toUpperCase() : "";

    const description =
      typeof body.description === "string" ? body.description.trim() : null;

    const branchId =
      typeof body.branchId === "string" && body.branchId.trim()
        ? body.branchId.trim()
        : null;

    if (!title || !code) {
      return NextResponse.json(
        { error: "Course title and course code are required." },
        { status: 400 },
      );
    }

    if (title.length > 150 || code.length > 40) {
      return NextResponse.json(
        { error: "Course title or code is too long." },
        { status: 400 },
      );
    }

    // Ensure the institute exists.
    const institute = await prisma.institute.findUnique({
      where: { id: instituteId },
      select: { id: true },
    });

    if (!institute) {
      return NextResponse.json(
        { error: "Institute not found." },
        { status: 404 },
      );
    }

    // Ensure the selected branch belongs to this institute.
    if (branchId) {
      const branch = await prisma.branch.findFirst({
        where: {
          id: branchId,
          instituteId,
          isActive: true,
        },
        select: { id: true },
      });

      if (!branch) {
        return NextResponse.json(
          { error: "Invalid or inactive branch." },
          { status: 400 },
        );
      }
    }

    const course = await prisma.course.create({
      data: {
        instituteId,
        branchId,
        title,
        code,
        description,
        status: "DRAFT",
      },
      select: {
        id: true,
        title: true,
        code: true,
        description: true,
        status: true,
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Course created successfully.",
        course,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes("Unique constraint")) {
      return NextResponse.json(
        { error: "This course code already exists in the institute." },
        { status: 409 },
      );
    }

    console.error("Course creation error:", error);

    return NextResponse.json(
      { error: "Unable to create course." },
      { status: 500 },
    );
  }
}
