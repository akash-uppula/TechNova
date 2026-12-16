import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";

type RouteContext = {
  params: Promise<{
    instituteId: string;
    branchId: string;
  }>;
};

export async function PATCH(request: Request, context: RouteContext) {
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

    const { instituteId, branchId } = await context.params;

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

    // Confirm that this branch belongs to this institute.
    const existingBranch = await prisma.branch.findFirst({
      where: {
        id: branchId,
        instituteId,
      },
      select: { id: true },
    });

    if (!existingBranch) {
      return NextResponse.json(
        { success: false, message: "Branch not found" },
        { status: 404 },
      );
    }

    const updatedBranch = await prisma.branch.update({
      where: { id: branchId },
      data: { name, slug },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });

    return NextResponse.json({
      success: true,
      branch: updatedBranch,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { success: false, message: "This branch slug is already in use." },
        { status: 409 },
      );
    }

    console.error("Branch update error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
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

    const { instituteId, branchId } = await context.params;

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

    const branch = await prisma.branch.findFirst({
      where: {
        id: branchId,
        instituteId,
      },
      select: {
        id: true,
      },
    });

    if (!branch) {
      return NextResponse.json(
        { success: false, message: "Branch not found" },
        { status: 404 },
      );
    }

    await prisma.branch.delete({
      where: {
        id: branchId,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Branch deleted successfully.",
    });
  } catch (error) {
    console.error("Branch deletion error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to delete branch. Check whether it has linked records.",
      },
      { status: 500 },
    );
  }
}
