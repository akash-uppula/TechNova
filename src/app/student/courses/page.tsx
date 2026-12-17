import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import EnrollButton from "./enroll-button";

export const instant = false;

export default async function StudentCoursesPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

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
      branchId: true,
      institute: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  const instituteCourses = await Promise.all(
    memberships.map(async (membership) => {
      const courses = await prisma.course.findMany({
        where: {
          instituteId: membership.institute.id,
          status: "PUBLISHED",
          OR: [
            { branchId: null },
            ...(membership.branchId ? [{ branchId: membership.branchId }] : []),
          ],
        },
        select: {
          id: true,
          title: true,
          code: true,
          description: true,
          branch: {
            select: { name: true },
          },
          enrollments: {
            where: {
              membershipId: membership.id,
            },
            select: {
              id: true,
              status: true,
            },
            take: 1,
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return {
        membershipId: membership.id,
        institute: membership.institute,
        courses,
      };
    }),
  );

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

          <h1 className="mt-4 text-3xl font-bold">Course Catalogue</h1>

          <p className="mt-2 text-slate-600">
            Discover and enroll in your available courses.
          </p>
        </div>

        {instituteCourses.length === 0 ? (
          <div className="rounded-xl border bg-white p-6 text-slate-600">
            No active institute memberships were found.
          </div>
        ) : (
          instituteCourses.map((group) => (
            <section key={group.membershipId} className="space-y-4">
              <h2 className="text-xl font-semibold">{group.institute.name}</h2>

              {group.courses.length === 0 ? (
                <div className="rounded-xl border bg-white p-6 text-slate-600">
                  No published courses are currently available.
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {group.courses.map((course) => {
                    const enrollment = course.enrollments[0];

                    return (
                      <article
                        key={course.id}
                        className="rounded-xl border bg-white p-6 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-lg font-semibold">
                              {course.title}
                            </h3>
                            <p className="mt-1 text-sm text-slate-500">
                              {course.code}
                            </p>
                          </div>

                          <span className="rounded-full bg-green-50 px-3 py-1 text-xs text-green-700">
                            Published
                          </span>
                        </div>

                        {course.description && (
                          <p className="mt-4 text-sm text-slate-600">
                            {course.description}
                          </p>
                        )}

                        <p className="mt-4 text-sm text-slate-500">
                          Branch: {course.branch?.name ?? "All branches"}
                        </p>

                        <div className="mt-5">
                          {enrollment?.status === "ENROLLED" ? (
                            <span className="font-medium text-green-700">
                              Already Enrolled
                            </span>
                          ) : enrollment?.status === "COMPLETED" ? (
                            <span className="font-medium text-blue-700">
                              Course Completed
                            </span>
                          ) : enrollment?.status === "DROPPED" ? (
                            <span className="font-medium text-slate-600">
                              Previously Dropped
                            </span>
                          ) : (
                            <EnrollButton
                              instituteId={group.institute.id}
                              courseId={course.id}
                            />
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ))
        )}
      </div>
    </main>
  );
}
