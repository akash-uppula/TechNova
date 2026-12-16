import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export const instant = false;

export default async function InstitutesPage() {
  // 1. Check the logged-in user
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  // 2. Retrieve only this user's active memberships
  const memberships = await prisma.instituteMembership.findMany({
    where: {
      userId: session.user.id,
      status: "ACTIVE",
      role: {
        scope: "INSTITUTE",
      },
    },
    select: {
      institute: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      role: {
        select: {
          name: true,
          code: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="mx-auto max-w-5xl p-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">My Institutes</h1>
          <p className="mt-2 text-gray-600">
            Manage your institute memberships on TestNova.
          </p>
        </div>

        <Link
          href="/institutes/new"
          className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white"
        >
          + Create Institute
        </Link>
      </div>

      {memberships.length === 0 ? (
        <div className="rounded-xl border p-8 text-center">
          <h2 className="text-xl font-semibold">No institutes yet</h2>
          <p className="mt-2 text-gray-600">
            Create your first institute to get started.
          </p>
          <Link
            href="/institutes/new"
            className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-3 text-white"
          >
            Create Your Institute
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {memberships.map((membership) => (
            <div
              key={membership.institute.id}
              className="rounded-xl border p-6 shadow-sm"
            >
              <h2 className="text-xl font-semibold">
                {membership.institute.name}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                URL: {membership.institute.slug}
              </p>

              <p className="mt-3 text-sm">
                Your role:{" "}
                <span className="font-semibold">{membership.role.name}</span>
              </p>

              <p className="mt-4 text-xs text-gray-500">Membership: Active</p>
              <Link
                href={`/institutes/${membership.institute.id}/branches`}
                className="mt-5 inline-block text-sm font-semibold text-blue-600 hover:underline"
              >
                Manage Branches →
              </Link>
              <Link
                href={`/institutes/${membership.institute.id}/students`}
                className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline"
              >
                Manage Students →
              </Link>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
