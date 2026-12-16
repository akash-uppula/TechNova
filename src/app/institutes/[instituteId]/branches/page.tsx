import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { hasInstitutePermission } from "@/lib/auth/permissions";
import BranchForm from "./branch-form";
import EditBranchForm from "./edit-branch-form";
import DeleteBranchButton from "./delete-branch-button";

export const instant = false;

export default async function BranchesPage({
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

  const allowed = await hasInstitutePermission(
    session.user.id,
    instituteId,
    "branches.manage",
  );

  if (!allowed) {
    notFound();
  }

  const institute = await prisma.institute.findUnique({
    where: { id: instituteId },
    select: {
      id: true,
      name: true,
    },
  });

  if (!institute) {
    notFound();
  }

  const branches = await prisma.branch.findMany({
    where: { instituteId },
    select: {
      id: true,
      name: true,
      slug: true,
    },
    orderBy: { name: "asc" },
  });

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      <div>
        <Link
          href="/institutes"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to My Institutes
        </Link>

        <h1 className="mt-4 text-3xl font-bold">Branch Management</h1>

        <p className="mt-2 text-gray-600">Institute: {institute.name}</p>
      </div>

      <section className="rounded-xl border p-6">
        <h2 className="mb-5 text-xl font-semibold">Add a New Branch</h2>

        <BranchForm instituteId={institute.id} />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">
          Existing Branches ({branches.length})
        </h2>

        {branches.length === 0 ? (
          <p className="rounded-xl border p-6 text-gray-600">
            No branches have been created yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {branches.map((branch) => (
              <div key={branch.id} className="rounded-xl border p-5">
                <h3 className="font-semibold">{branch.name}</h3>
                <p className="mt-2 text-sm text-gray-500">
                  Slug: {branch.slug}
                </p>
                <EditBranchForm
                  instituteId={institute.id}
                  branchId={branch.id}
                  initialName={branch.name}
                  initialSlug={branch.slug}
                />
                <DeleteBranchButton
                  instituteId={institute.id}
                  branchId={branch.id}
                  branchName={branch.name}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
