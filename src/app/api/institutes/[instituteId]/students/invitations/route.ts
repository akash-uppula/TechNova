import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";

type RouteContext = {
  params: Promise<{ instituteId: string }>;
};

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

    // 2. Check permission within this institute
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

    // 3. Validate the submitted information
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("email" in body) ||
      !("firstName" in body) ||
      typeof body.email !== "string" ||
      typeof body.firstName !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid invitation details." },
        { status: 400 },
      );
    }

    const email = body.email.trim().toLowerCase();
    const firstName = body.firstName.trim();

    let lastName: string | null = null;
    let branchId: string | null = null;

    if ("lastName" in body && body.lastName !== undefined) {
      if (typeof body.lastName !== "string") {
        return NextResponse.json(
          { success: false, message: "Invalid last name." },
          { status: 400 },
        );
      }

      lastName = body.lastName.trim() || null;
    }

    if ("branchId" in body && body.branchId !== null) {
      if (typeof body.branchId !== "string") {
        return NextResponse.json(
          { success: false, message: "Invalid branch." },
          { status: 400 },
        );
      }

      branchId = body.branchId;
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      firstName.length < 2 ||
      firstName.length > 100 ||
      (lastName !== null && lastName.length > 100)
    ) {
      return NextResponse.json(
        { success: false, message: "Please enter valid student details." },
        { status: 400 },
      );
    }

    // 4. Confirm the institute exists
    const institute = await prisma.institute.findUnique({
      where: { id: instituteId },
      select: { id: true, name: true },
    });

    if (!institute) {
      return NextResponse.json(
        { success: false, message: "Institute not found." },
        { status: 404 },
      );
    }

    // 5. Confirm the branch belongs to this institute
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

    // 6. Prevent invitations for existing active members
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      const existingMembership = await prisma.instituteMembership.findUnique({
        where: {
          userId_instituteId: {
            userId: existingUser.id,
            instituteId,
          },
        },
        select: { id: true },
      });

      if (existingMembership) {
        return NextResponse.json(
          {
            success: false,
            message: "This user already has a membership in this institute.",
          },
          { status: 409 },
        );
      }
    }

    // 7. Prevent duplicate pending invitations
    const pendingInvitation = await prisma.studentInvitation.findFirst({
      where: {
        instituteId,
        email,
        status: "PENDING",
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });

    if (pendingInvitation) {
      return NextResponse.json(
        {
          success: false,
          message: "A pending invitation already exists for this email.",
        },
        { status: 409 },
      );
    }

    // 8. Generate a secure random token
    const rawToken = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256").update(rawToken).digest("hex");

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // 9. Save only the token hash
    await prisma.studentInvitation.create({
      data: {
        instituteId,
        branchId,
        invitedById: session.user.id,
        email,
        firstName,
        lastName,
        tokenHash,
        expiresAt,
      },
    });

    // 10. Return the invitation link for the authorized staff member
    const inviteUrl = new URL(
      `/invitations/accept?token=${rawToken}`,
      request.url,
    ).toString();

    return NextResponse.json(
      {
        success: true,
        message: "Student invitation created successfully.",
        inviteUrl,
        expiresAt,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Student invitation error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error." },
      { status: 500 },
    );
  }
}
