import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export const instant = false;

export default async function CourseDetailsPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  const { courseId } = await params;

  const enrollment = await prisma.courseEnrollment.findFirst({
    where: {
      courseId,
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
      membershipId: true,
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
            select: { name: true },
          },
          institute: {
            select: { name: true },
          },
          modules: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              title: true,
              description: true,
              order: true,
              lessons: {
                orderBy: { order: "asc" },
                select: {
                  id: true,
                  title: true,
                  order: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!enrollment) notFound();

  // Calculate course progress.
  const totalLessons = await prisma.courseLesson.count({
    where: {
      module: {
        courseId,
      },
    },
  });

  const completedLessons = await prisma.studentLessonProgress.count({
    where: {
      membershipId: enrollment.membershipId,
      status: "COMPLETED",
      lesson: {
        module: {
          courseId,
        },
      },
    },
  });

  const progressPercentage =
    totalLessons === 0
      ? 0
      : Math.round((completedLessons / totalLessons) * 100);

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          href="/student/my-courses"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to My Courses
        </Link>

        <section className="rounded-xl border bg-white p-8 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">
                {enrollment.course.institute.name}
              </p>

              <h1 className="mt-2 text-3xl font-bold">
                {enrollment.course.title}
              </h1>

              <p className="mt-2 text-slate-500">
                Course Code: {enrollment.course.code}
              </p>
            </div>

            <span className="rounded-full bg-green-50 px-3 py-1 text-sm text-green-700">
              {enrollment.status}
            </span>
          </div>

          {enrollment.course.description && (
            <p className="mt-6 leading-7 text-slate-600">
              {enrollment.course.description}
            </p>
          )}

          <div className="mt-8 grid gap-4 border-t pt-6 sm:grid-cols-2">
            <div>
              <p className="text-sm text-slate-500">Course Branch</p>
              <p className="mt-1 font-medium">
                {enrollment.course.branch?.name ?? "All branches"}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Enrollment Date</p>
              <p className="mt-1 font-medium">
                {enrollment.enrolledAt.toLocaleDateString("en-IN")}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Course Status</p>
              <p className="mt-1 font-medium">{enrollment.status}</p>
            </div>
          </div>

          {/* Course Progress */}
          <div className="mt-8 border-t pt-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Course Progress</h2>

              <span className="font-semibold text-blue-700">
                {progressPercentage}%
              </span>
            </div>

            <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>

            <p className="mt-2 text-sm text-slate-500">
              {completedLessons} of {totalLessons} lessons completed
            </p>
          </div>
        </section>

        <section className="space-y-5 rounded-xl border bg-white p-8">
          <div>
            <h2 className="text-xl font-semibold">Course Syllabus</h2>
            <p className="mt-1 text-sm text-slate-500">
              Select a lesson to start learning.
            </p>
          </div>

          {enrollment.course.modules.length === 0 ? (
            <p className="rounded-lg bg-slate-50 p-4 text-slate-600">
              No modules have been added to this course yet.
            </p>
          ) : (
            enrollment.course.modules.map((module) => (
              <article key={module.id} className="rounded-lg border p-5">
                <h3 className="font-semibold">
                  Module {module.order}: {module.title}
                </h3>

                {module.description && (
                  <p className="mt-2 text-sm text-slate-600">
                    {module.description}
                  </p>
                )}

                <div className="mt-4 space-y-2">
                  {module.lessons.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No lessons available in this module.
                    </p>
                  ) : (
                    module.lessons.map((lesson) => (
                      <Link
                        key={lesson.id}
                        href={`/student/my-courses/${enrollment.course.id}/lessons/${lesson.id}`}
                        className="block rounded-lg bg-slate-50 p-3 text-sm text-blue-700 hover:bg-blue-50"
                      >
                        Lesson {lesson.order}: {lesson.title}
                        <span className="float-right">Open →</span>
                      </Link>
                    ))
                  )}
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
