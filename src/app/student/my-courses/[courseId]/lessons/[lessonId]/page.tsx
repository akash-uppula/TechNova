import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import CompleteLessonButton from "./complete-button";

export const instant = false;

export default async function StudentLessonPage({
  params,
}: {
  params: Promise<{
    courseId: string;
    lessonId: string;
  }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  const { courseId, lessonId } = await params;

  // Verify that this student is enrolled in the course.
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
      membershipId: true,
      course: {
        select: {
          id: true,
          title: true,
        },
      },
    },
  });

  if (!enrollment) notFound();

  // Verify that this lesson belongs to the enrolled course.
  const lesson = await prisma.courseLesson.findFirst({
    where: {
      id: lessonId,
      module: {
        courseId,
      },
    },
    select: {
      id: true,
      title: true,
      content: true,
      order: true,
      module: {
        select: {
          title: true,
          order: true,
        },
      },
    },
  });

  if (!lesson) notFound();

  // Retrieve this student's progress for this lesson.
  const progress = await prisma.studentLessonProgress.findUnique({
    where: {
      membershipId_lessonId: {
        membershipId: enrollment.membershipId,
        lessonId: lesson.id,
      },
    },
    select: {
      status: true,
      completedAt: true,
    },
  });

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          href={`/student/my-courses/${courseId}`}
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Course Syllabus
        </Link>

        <section className="rounded-xl border bg-white p-8 shadow-sm">
          <p className="text-sm text-slate-500">{enrollment.course.title}</p>

          <p className="mt-4 text-sm text-slate-500">
            Module {lesson.module.order}: {lesson.module.title}
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Lesson {lesson.order}: {lesson.title}
          </h1>

          <div className="mt-6 border-t pt-5">
            <p className="text-sm font-medium text-slate-500">
              Learning Status
            </p>

            <p className="mt-1 font-semibold">
              {progress?.status ?? "NOT_STARTED"}
            </p>

            {progress?.completedAt && (
              <p className="mt-1 text-sm text-slate-500">
                Completed on: {progress.completedAt.toLocaleDateString("en-IN")}
              </p>
            )}

            <CompleteLessonButton
              courseId={courseId}
              lessonId={lesson.id}
              completed={progress?.status === "COMPLETED"}
            />
          </div>
        </section>

        <section className="rounded-xl border bg-white p-8 shadow-sm">
          <h2 className="text-xl font-semibold">Lesson Content</h2>

          {lesson.content ? (
            <div className="mt-5 whitespace-pre-wrap leading-8 text-slate-700">
              {lesson.content}
            </div>
          ) : (
            <p className="mt-5 text-slate-500">
              Lesson content has not been added yet. Please check back later.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
