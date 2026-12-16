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
      "branches.manage",
    );

    if (!allowed) {
      return NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 },
      );
    }

    const branches = await prisma.branch.findMany({
      where: { instituteId },
      select: {
        id: true,
        name: true,
        slug: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      success: true,
      branches,
    });
  } catch (error) {
    console.error("Branch retrieval error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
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
      "branches.manage",
    );

    if (!allowed) {
      return NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 },
      );
    }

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
        { success: false, message: "Invalid branch name or slug" },
        { status: 400 },
      );
    }

    const branch = await prisma.branch.create({
      data: {
        name,
        slug,
        instituteId,
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        branch,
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
        { success: false, message: "This branch slug already exists." },
        { status: 409 },
      );
    }

    console.error("Branch creation error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}
