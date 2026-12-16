import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";

type RouteContext = {
  params: Promise<{ instituteId: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    const { instituteId } = await context.params;

    const allowed = await hasInstitutePermission(
      session.user.id,
      instituteId,
      "students.read",
    );

    if (!allowed) {
      return NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 },
      );
    }

    const students = await prisma.instituteMembership.findMany({
      where: {
        instituteId,
        status: "ACTIVE",
        role: {
          code: "STUDENT",
          scope: "INSTITUTE",
        },
      },
      select: {
        id: true,
        joinedAt: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        branch: {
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

    return NextResponse.json({
      success: true,
      students,
    });
  } catch (error) {
    console.error("Student list error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    // 1. Authenticate the staff member
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    const { instituteId } = await context.params;

    // 2. Check institute-specific permission
    const allowed = await hasInstitutePermission(
      session.user.id,
      instituteId,
      "students.manage",
    );

    if (!allowed) {
      return NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 },
      );
    }

    // 3. Validate request data
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("email" in body) ||
      typeof body.email !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "A valid student email is required." },
        { status: 400 },
      );
    }

    const email = body.email.trim().toLowerCase();

    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: "Invalid email address." },
        { status: 400 },
      );
    }

    let branchId: string | null = null;

    if ("branchId" in body && body.branchId !== null) {
      if (typeof body.branchId !== "string") {
        return NextResponse.json(
          { success: false, message: "Invalid branch ID." },
          { status: 400 },
        );
      }

      branchId = body.branchId;
    }

    // 4. Verify that the selected branch belongs to this institute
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
          { success: false, message: "Invalid institute branch." },
          { status: 400 },
        );
      }
    }

    // 5. Find the existing registered student account
    const student = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          message: "No registered account found for this email.",
        },
        { status: 404 },
      );
    }

    // 6. Find the Student role
    const studentRole = await prisma.role.findUnique({
      where: {
        code_scope: {
          code: "STUDENT",
          scope: "INSTITUTE",
        },
      },
      select: { id: true },
    });

    if (!studentRole) {
      return NextResponse.json(
        { success: false, message: "Student role is not configured." },
        { status: 500 },
      );
    }

    // 7. Create the membership and role assignment atomically
    const membership = await prisma.$transaction(async (tx) => {
      return tx.instituteMembership.create({
        data: {
          userId: student.id,
          instituteId,
          roleId: studentRole.id,
          branchId,
          status: "ACTIVE",
          joinedAt: new Date(),
        },
        select: {
          id: true,
          instituteId: true,
          branchId: true,
          status: true,
          role: {
            select: {
              name: true,
              code: true,
            },
          },
        },
      });
    });

    return NextResponse.json(
      {
        success: true,
        message: "Student enrolled successfully.",
        membership,
      },
      { status: 201 },
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This user already has a membership in this institute.",
        },
        { status: 409 },
      );
    }

    console.error("Student admission error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error." },
      { status: 500 },
    );
  }
}
