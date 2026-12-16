import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { createHash } from "crypto";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function POST(request: NextRequest) {
  try {
    // 1. Require a signed-in user.
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Please log in before accepting an invitation." },
        { status: 401 },
      );
    }

    // 2. Validate the invitation token.
    const body = await request.json();
    const token = typeof body.token === "string" ? body.token.trim() : "";

    if (!token || token.length > 200) {
      return NextResponse.json(
        { error: "A valid invitation token is required." },
        { status: 400 },
      );
    }

    // 3. Hash the token. Only the hash is stored in the database.
    const tokenHash = createHash("sha256").update(token).digest("hex");

    const now = new Date();

    // 4. Accept the invitation inside a database transaction.
    const result = await prisma.$transaction(async (tx) => {
      const invitation = await tx.studentInvitation.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          instituteId: true,
          branchId: true,
          email: true,
          status: true,
          expiresAt: true,
        },
      });

      if (
        !invitation ||
        invitation.status !== "PENDING" ||
        invitation.expiresAt <= now
      ) {
        throw new Error("INVITATION_INVALID");
      }

      // 5. Require a verified email matching the invitation.
      if (
        !session.user.emailVerified ||
        session.user.email.trim().toLowerCase() !==
          invitation.email.trim().toLowerCase()
      ) {
        throw new Error("EMAIL_NOT_VERIFIED_OR_MISMATCHED");
      }

      // 6. Find the institute's Student role.
      const studentRole = await tx.role.findUnique({
        where: {
          code_scope: {
            code: "STUDENT",
            scope: "INSTITUTE",
          },
        },
        select: { id: true },
      });

      if (!studentRole) {
        throw new Error("STUDENT_ROLE_NOT_FOUND");
      }

      // 7. Do not silently replace an existing membership.
      const existingMembership = await tx.instituteMembership.findUnique({
        where: {
          userId_instituteId: {
            userId: session.user.id,
            instituteId: invitation.instituteId,
          },
        },
        select: { id: true },
      });

      if (existingMembership) {
        throw new Error("MEMBERSHIP_ALREADY_EXISTS");
      }

      // 8. Claim the invitation only if it is still pending.
      const claimed = await tx.studentInvitation.updateMany({
        where: {
          id: invitation.id,
          status: "PENDING",
          expiresAt: { gt: now },
        },
        data: {
          status: "ACCEPTED",
        },
      });

      if (claimed.count !== 1) {
        throw new Error("INVITATION_ALREADY_USED");
      }

      // 9. Create the student's institute membership.
      const membership = await tx.instituteMembership.create({
        data: {
          userId: session.user.id,
          instituteId: invitation.instituteId,
          roleId: studentRole.id,
          branchId: invitation.branchId,
          status: "ACTIVE",
          joinedAt: now,
        },
        select: {
          id: true,
          instituteId: true,
          branchId: true,
        },
      });

      return membership;
    });

    return NextResponse.json({
      message: "Invitation accepted successfully.",
      membership: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, { message: string; status: number }> = {
        INVITATION_INVALID: {
          message: "This invitation is invalid or has expired.",
          status: 400,
        },
        EMAIL_NOT_VERIFIED_OR_MISMATCHED: {
          message:
            "Verify your email address and make sure it matches the invitation.",
          status: 403,
        },
        STUDENT_ROLE_NOT_FOUND: {
          message: "The Student role has not been configured.",
          status: 500,
        },
        MEMBERSHIP_ALREADY_EXISTS: {
          message: "You already have a membership in this institute.",
          status: 409,
        },
        INVITATION_ALREADY_USED: {
          message: "This invitation has already been used.",
          status: 409,
        },
      };

      const knownError = messages[error.message];

      if (knownError) {
        return NextResponse.json(
          { error: knownError.message },
          { status: knownError.status },
        );
      }

      console.error("Student invitation acceptance failed:", error);
    }

    return NextResponse.json(
      { error: "Something went wrong while accepting the invitation." },
      { status: 500 },
    );
  }
}
