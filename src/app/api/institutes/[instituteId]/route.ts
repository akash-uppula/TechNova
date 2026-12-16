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
    // 1. Verify the logged-in user
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    // 2. Get the requested institute ID
    const { instituteId } = await context.params;

    // 3. Check institute-specific permission
    const allowed = await hasInstitutePermission(
      session.user.id,
      instituteId,
      "institutes.read",
    );

    if (!allowed) {
      return NextResponse.json(
        { success: false, message: "Forbidden: insufficient permissions" },
        { status: 403 },
      );
    }

    // 4. Fetch only the requested institute
    const institute = await prisma.institute.findUnique({
      where: { id: instituteId },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });

    if (!institute) {
      return NextResponse.json(
        { success: false, message: "Institute not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      institute,
    });
  } catch (error) {
    console.error("Institute API error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}
