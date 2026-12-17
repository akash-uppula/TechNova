import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export const instant = false;

export default async function StudentDashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  // 1. Retrieve active student memberships.
  const memberships = await prisma.instituteMembership.findMany({
    where: {
      userId: session.user.id,
      status: "ACTIVE",
      role: {
        code: "STUDENT",
        scope: "INSTITUTE",
      },
    },
    select: {
      id: true,
      joinedAt: true,
      institute: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      branch: {
        select: {
          name: true,
          city: true,
          state: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  // 2. Retrieve enrolled courses for active memberships.
  const enrollments = await prisma.courseEnrollment.findMany({
    where: {
      membershipId: {
        in: memberships.map((membership) => membership.id),
      },
      status: {
        in: ["ENROLLED", "COMPLETED"],
      },
    },
    select: {
      id: true,
      status: true,
      course: {
        select: {
          id: true,
          modules: {
            select: {
              lessons: {
                select: {
                  id: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const enrolledCourses = enrollments.length;

  const completedCourses = enrollments.filter(
    (enrollment) => enrollment.status === "COMPLETED",
  ).length;

  // 3. Count lessons belonging to enrolled courses.
  const lessonIds = [
    ...new Set(
      enrollments.flatMap((enrollment) =>
        enrollment.course.modules.flatMap((module) =>
          module.lessons.map((lesson) => lesson.id),
        ),
      ),
    ),
  ];

  const totalLessons = lessonIds.length;

  // 4. Count completed lessons for this student.
  const completedLessons = await prisma.studentLessonProgress.count({
    where: {
      membershipId: {
        in: memberships.map((membership) => membership.id),
      },
      lessonId: {
        in: lessonIds,
      },
      status: "COMPLETED",
    },
  });

  const progressPercentage =
    totalLessons === 0
      ? 0
      : Math.round((completedLessons / totalLessons) * 100);

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white px-6 py-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-blue-700">TestNova</h1>
            <p className="text-sm text-slate-500">Student Learning Dashboard</p>
          </div>

          <span className="text-sm font-medium text-slate-600">
            {session.user.name}
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        <section>
          <h2 className="text-3xl font-bold text-slate-900">
            Welcome, {session.user.name}!
          </h2>

          <p className="mt-2 text-slate-600">
            Your learning journey starts here.
          </p>
        </section>

        {memberships.length === 0 ? (
          <section className="rounded-xl border bg-white p-8">
            <h3 className="text-xl font-semibold">
              No active student enrollment
            </h3>

            <p className="mt-2 text-slate-600">
              You are not currently enrolled as a student in an institute.
              Contact your institute administrator if you believe this is
              incorrect.
            </p>
          </section>
        ) : (
          <section className="space-y-5">
            <h3 className="text-xl font-semibold text-slate-900">
              My Institutes
            </h3>

            <div className="grid gap-5 md:grid-cols-2">
              {memberships.map((membership) => (
                <article
                  key={membership.id}
                  className="rounded-xl border bg-white p-6 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h4 className="text-xl font-semibold text-slate-900">
                        {membership.institute.name}
                      </h4>
                      <p className="mt-1 text-sm text-slate-500">Student</p>
                    </div>

                    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                      Active
                    </span>
                  </div>

                  <div className="mt-6 space-y-3 text-sm text-slate-600">
                    <p>
                      <strong>Branch:</strong>{" "}
                      {membership.branch?.name ?? "Not assigned"}
                    </p>

                    {membership.branch?.city && (
                      <p>
                        <strong>City:</strong> {membership.branch.city}
                      </p>
                    )}

                    {membership.branch?.state && (
                      <p>
                        <strong>State:</strong> {membership.branch.state}
                      </p>
                    )}

                    <p>
                      <strong>Joined:</strong>{" "}
                      {membership.joinedAt
                        ? membership.joinedAt.toLocaleDateString("en-IN")
                        : "Not available"}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Learning Statistics */}
        <section className="space-y-5">
          <h3 className="text-xl font-semibold text-slate-900">
            Learning Overview
          </h3>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border bg-white p-6">
              <p className="text-sm text-slate-500">Enrolled Courses</p>
              <p className="mt-2 text-3xl font-bold text-blue-700">
                {enrolledCourses}
              </p>
            </div>

            <div className="rounded-xl border bg-white p-6">
              <p className="text-sm text-slate-500">Completed Courses</p>
              <p className="mt-2 text-3xl font-bold text-green-700">
                {completedCourses}
              </p>
            </div>

            <div className="rounded-xl border bg-white p-6">
              <p className="text-sm text-slate-500">Lessons Completed</p>
              <p className="mt-2 text-3xl font-bold text-blue-700">
                {completedLessons}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Out of {totalLessons} lessons
              </p>
            </div>

            <div className="rounded-xl border bg-white p-6">
              <p className="text-sm text-slate-500">Overall Progress</p>
              <p className="mt-2 text-3xl font-bold text-blue-700">
                {progressPercentage}%
              </p>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Navigation */}
        <section className="flex flex-wrap gap-3">
          <Link
            href="/student/courses"
            className="rounded-lg bg-blue-700 px-5 py-3 font-medium text-white"
          >
            Browse Courses
          </Link>

          <Link
            href="/student/my-courses"
            className="rounded-lg border border-blue-700 px-5 py-3 font-medium text-blue-700"
          >
            My Enrolled Courses
          </Link>
        </section>

        <div>
          <Link
            href="/dashboard"
            className="text-sm text-blue-600 hover:underline"
          >
            Back to main dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
