import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";
import CourseForm from "./course-form";
import PublishCourseButton from "./publish-course-button";

export const instant = false;

export default async function CoursesPage({
  params,
}: {
  params: Promise<{ instituteId: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  const { instituteId } = await params;

  const canRead = await hasInstitutePermission(
    session.user.id,
    instituteId,
    "institutes.read",
  );

  if (!canRead) notFound();

  const institute = await prisma.institute.findUnique({
    where: { id: instituteId },
    select: { id: true, name: true },
  });

  if (!institute) notFound();

  const canManage = await hasInstitutePermission(
    session.user.id,
    instituteId,
    "courses.manage",
  );

  const courses = await prisma.course.findMany({
    where: { instituteId },
    select: {
      id: true,
      title: true,
      code: true,
      description: true,
      status: true,
      createdAt: true,
      branch: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const branches = canManage
    ? await prisma.branch.findMany({
        where: { instituteId, isActive: true },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      })
    : [];

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-6">
      <div>
        <Link
          href="/institutes"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to My Institutes
        </Link>

        <h1 className="mt-4 text-3xl font-bold">Course Management</h1>
        <p className="mt-2 text-gray-600">Institute: {institute.name}</p>
      </div>

      {canManage && (
        <section className="rounded-xl border p-6">
          <h2 className="mb-5 text-xl font-semibold">Create a Course</h2>
          <CourseForm instituteId={institute.id} branches={branches} />
        </section>
      )}

      <section>
        <h2 className="mb-4 text-xl font-semibold">
          Courses ({courses.length})
        </h2>

        {courses.length === 0 ? (
          <div className="rounded-xl border p-6 text-gray-600">
            No courses have been created yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-4">Course</th>
                  <th className="p-4">Code</th>
                  <th className="p-4">Branch</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>

              <tbody>
                {courses.map((course) => (
                  <tr key={course.id} className="border-t">
                    <td className="p-4">
                      <Link
                        href={`/institutes/${instituteId}/courses/${course.id}`}
                        className="inline-block rounded-lg bg-blue-700 px-4 text-sm font-medium text-white"
                      >
                        <p className="font-medium">{course.title}</p>
                      </Link>
                      {course.description && (
                        <p className="mt-1 text-gray-500">
                          {course.description}
                        </p>
                      )}
                    </td>
                    <td className="p-4">{course.code}</td>
                    <td className="p-4">
                      {course.branch?.name ?? "All branches"}
                    </td>
                    <td className="p-4">{course.status}</td>
                    <td className="p-4">
                      {canManage && course.status === "DRAFT" && (
                        <PublishCourseButton
                          instituteId={institute.id}
                          courseId={course.id}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
