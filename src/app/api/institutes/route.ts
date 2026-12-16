import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function POST(request: Request) {
  try {
    // 1. Verify the user's session
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    // 2. Read and validate the request body
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("name" in body) ||
      !("slug" in body) ||
      typeof body.name !== "string" ||
      typeof body.slug !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid request body" },
        { status: 400 },
      );
    }

    const name = body.name.trim();
    const slug = body.slug.trim().toLowerCase();

    if (
      name.length < 2 ||
      name.length > 100 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
      slug.length > 60
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid institute name or slug" },
        { status: 400 },
      );
    }

    // 3. Find the institute owner role
    const ownerRole = await prisma.role.findUnique({
      where: {
        code_scope: {
          code: "INSTITUTE_OWNER",
          scope: "INSTITUTE",
        },
      },
      select: {
        id: true,
      },
    });

    if (!ownerRole) {
      return NextResponse.json(
        { success: false, message: "Institute owner role is not configured" },
        { status: 500 },
      );
    }

    // 4. Create the institute and owner membership together
    const result = await prisma.$transaction(async (tx) => {
      const institute = await tx.institute.create({
        data: {
          name,
          slug,
        },
        select: {
          id: true,
          name: true,
          slug: true,
        },
      });

      await tx.instituteMembership.create({
        data: {
          userId: session.user.id,
          instituteId: institute.id,
          roleId: ownerRole.id,
          status: "ACTIVE",
        },
      });

      return institute;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Institute created successfully.",
        institute: result,
        role: "INSTITUTE_OWNER",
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
        { success: false, message: "This institute slug is already in use." },
        { status: 409 },
      );
    }

    console.error("Institute creation error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}
