import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export const instant = false;

export default async function MyCoursesPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  const enrollments = await prisma.courseEnrollment.findMany({
    where: {
      membership: {
        userId: session.user.id,
        status: "ACTIVE",
        role: {
          code: "STUDENT",
          scope: "INSTITUTE",
        },
      },
      status: {
        in: ["ENROLLED", "COMPLETED"],
      },
    },
    select: {
      id: true,
      status: true,
      enrolledAt: true,
      completedAt: true,
      course: {
        select: {
          id: true,
          title: true,
          code: true,
          description: true,
          branch: {
            select: {
              name: true,
            },
          },
          institute: {
            select: {
              name: true,
            },
          },
        },
      },
      membership: {
        select: {
          branch: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      enrolledAt: "desc",
    },
  });

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl space-y-8">
        <div>
          <Link
            href="/student"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Back to Student Dashboard
          </Link>

          <h1 className="mt-4 text-3xl font-bold">My Enrolled Courses</h1>

          <p className="mt-2 text-slate-600">
            View your enrolled and completed courses.
          </p>
        </div>

        {enrollments.length === 0 ? (
          <div className="rounded-xl border bg-white p-8 text-center">
            <h2 className="text-lg font-semibold">No enrolled courses yet</h2>

            <p className="mt-2 text-slate-600">
              Browse the course catalogue to find courses available to you.
            </p>

            <Link
              href="/student/courses"
              className="mt-5 inline-block rounded-lg bg-blue-700 px-5 py-3 font-medium text-white"
            >
              Browse Courses
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {enrollments.map((enrollment) => (
              <article
                key={enrollment.id}
                className="rounded-xl border bg-white p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/student/my-courses/${enrollment.course.id}`}
                      className="text-lg font-semibold text-blue-700 hover:underline"
                    >
                      {enrollment.course.title}
                    </Link>

                    <p className="mt-1 text-sm text-slate-500">
                      {enrollment.course.code}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      enrollment.status === "COMPLETED"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-green-50 text-green-700"
                    }`}
                  >
                    {enrollment.status === "COMPLETED"
                      ? "Completed"
                      : "Enrolled"}
                  </span>
                </div>

                {enrollment.course.description && (
                  <p className="mt-4 text-sm text-slate-600">
                    {enrollment.course.description}
                  </p>
                )}

                <div className="mt-5 space-y-2 text-sm text-slate-500">
                  <p>Institute: {enrollment.course.institute.name}</p>

                  <p>
                    Course branch:{" "}
                    {enrollment.course.branch?.name ?? "All branches"}
                  </p>

                  <p>
                    Your branch:{" "}
                    {enrollment.membership.branch?.name ?? "Not assigned"}
                  </p>

                  <p>
                    Enrolled on:{" "}
                    {enrollment.enrolledAt.toLocaleDateString("en-IN")}
                  </p>

                  {enrollment.completedAt && (
                    <p>
                      Completed on:{" "}
                      {enrollment.completedAt.toLocaleDateString("en-IN")}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
