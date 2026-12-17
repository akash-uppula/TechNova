import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";

import ModuleForm from "./module-form";
import LessonForm from "./lesson-form";

export const instant = false;

export default async function InstituteCoursePage({
  params,
}: {
  params: Promise<{
    instituteId: string;
    courseId: string;
  }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  const { instituteId, courseId } = await params;

  const canManage = await hasInstitutePermission(
    session.user.id,
    instituteId,
    "courses.manage",
  );

  const course = await prisma.course.findFirst({
    where: {
      id: courseId,
      instituteId,
    },
    select: {
      id: true,
      title: true,
      code: true,
      description: true,
      modules: {
        orderBy: {
          order: "asc",
        },
        select: {
          id: true,
          title: true,
          description: true,
          order: true,
          lessons: {
            orderBy: {
              order: "asc",
            },
            select: {
              id: true,
              title: true,
              order: true,
            },
          },
        },
      },
    },
  });

  if (!course) notFound();

  if (!canManage) {
    redirect("/institutes");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <Link
          href={`/institutes/${instituteId}/courses`}
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Courses
        </Link>

        <section>
          <h1 className="text-3xl font-bold">{course.title}</h1>

          <p className="mt-2 text-slate-500">Course Code: {course.code}</p>

          {course.description && (
            <p className="mt-3 text-slate-600">{course.description}</p>
          )}
        </section>

        <ModuleForm instituteId={instituteId} courseId={course.id} />

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Course Syllabus</h2>

          {course.modules.length === 0 ? (
            <div className="rounded-xl border bg-white p-6 text-slate-600">
              No modules have been added yet.
            </div>
          ) : (
            course.modules.map((module) => (
              <article
                key={module.id}
                className="rounded-xl border bg-white p-6"
              >
                <h3 className="text-lg font-semibold">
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
                      No lessons added yet.
                    </p>
                  ) : (
                    module.lessons.map((lesson) => (
                      <div
                        key={lesson.id}
                        className="rounded-lg bg-slate-50 p-3 text-sm"
                      >
                        Lesson {lesson.order}: {lesson.title}
                      </div>
                    ))
                  )}
                </div>
                <LessonForm
                  instituteId={instituteId}
                  courseId={course.id}
                  moduleId={module.id}
                />
              </article>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
