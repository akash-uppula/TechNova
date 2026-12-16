import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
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

    const memberships = await prisma.instituteMembership.findMany({
      where: {
        userId: session.user.id,
        status: "ACTIVE",
        role: {
          scope: "INSTITUTE",
        },
      },
      select: {
        institute: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        role: {
          select: {
            name: true,
            code: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      institutes: memberships.map((membership) => ({
        ...membership.institute,
        role: membership.role,
      })),
    });
  } catch (error) {
    console.error("Institute membership API error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}
