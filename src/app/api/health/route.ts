import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json(
      {
        success: true,
        application: "TestNova",
        backend: "running",
        database: "connected",
        message: "TestNova backend is healthy.",
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        application: "TestNova",
        backend: "running",
        database: "disconnected",
        message: "Database connection failed.",
      },
      { status: 503 },
    );
  }
}
