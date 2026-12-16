import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";
import StudentAdmissionForm from "./student-admission-form";
import InvitationForm from "./invitation-form";

export const instant = false;

export default async function StudentsPage({
  params,
}: {
  params: Promise<{ instituteId: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const { instituteId } = await params;

  const canRead = await hasInstitutePermission(
    session.user.id,
    instituteId,
    "students.read",
  );

  if (!canRead) {
    notFound();
  }

  const institute = await prisma.institute.findUnique({
    where: { id: instituteId },
    select: { id: true, name: true },
  });

  if (!institute) {
    notFound();
  }

  const canManage = await hasInstitutePermission(
    session.user.id,
    instituteId,
    "students.manage",
  );

  const students = await prisma.instituteMembership.findMany({
    where: {
      instituteId,
      status: "ACTIVE",
      role: {
        code: "STUDENT",
        scope: "INSTITUTE",
      },
    },
    select: {
      id: true,
      joinedAt: true,
      user: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      branch: {
        select: { name: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const branches = canManage
    ? await prisma.branch.findMany({
        where: {
          instituteId,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
        },
        orderBy: { name: "asc" },
      })
    : [];

  const invitations = await prisma.studentInvitation.findMany({
    where: { instituteId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      status: true,
      expiresAt: true,
      createdAt: true,
      branch: {
        select: { name: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const invitationRows = invitations.map((invitation) => ({
    ...invitation,
    status:
      invitation.status === "PENDING" && invitation.expiresAt <= new Date()
        ? "EXPIRED"
        : invitation.status,
  }));

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-6">
      <div>
        <Link
          href="/institutes"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to My Institutes
        </Link>

        <h1 className="mt-4 text-3xl font-bold">Student Management</h1>

        <p className="mt-2 text-gray-600">Institute: {institute.name}</p>
      </div>

      {canManage && (
        <section className="rounded-xl border p-6">
          <h2 className="mb-5 text-xl font-semibold">Admit a Student</h2>

          <StudentAdmissionForm
            instituteId={institute.id}
            branches={branches}
          />
        </section>
      )}

      {canManage && (
        <section className="rounded-xl border p-6">
          <h2 className="mb-5 text-xl font-semibold">Invite a New Student</h2>

          <InvitationForm instituteId={institute.id} branches={branches} />
        </section>
      )}

      <section>
        <h2 className="mb-4 text-xl font-semibold">
          Enrolled Students ({students.length})
        </h2>

        {students.length === 0 ? (
          <div className="rounded-xl border p-6 text-gray-600">
            No students have been enrolled yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-4">Student</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Branch</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>

              <tbody>
                {students.map((membership) => (
                  <tr key={membership.id} className="border-t">
                    <td className="p-4 font-medium">
                      {membership.user.firstName}{" "}
                      {membership.user.lastName ?? ""}
                    </td>

                    <td className="p-4">{membership.user.email}</td>

                    <td className="p-4">
                      {membership.branch?.name ?? "Not assigned"}
                    </td>

                    <td className="p-4">
                      <span className="text-green-700">Active</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">
          Student Invitations ({invitationRows.length})
        </h2>

        {invitationRows.length === 0 ? (
          <div className="rounded-xl border p-6 text-gray-600">
            No student invitations have been created.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-4">Student</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Branch</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Expires</th>
                </tr>
              </thead>

              <tbody>
                {invitationRows.map((invitation) => (
                  <tr key={invitation.id} className="border-t">
                    <td className="p-4 font-medium">
                      {invitation.firstName} {invitation.lastName ?? ""}
                    </td>

                    <td className="p-4">{invitation.email}</td>

                    <td className="p-4">
                      {invitation.branch?.name ?? "Not assigned"}
                    </td>

                    <td className="p-4">{invitation.status}</td>

                    <td className="p-4">
                      {invitation.expiresAt.toLocaleDateString("en-IN")}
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
