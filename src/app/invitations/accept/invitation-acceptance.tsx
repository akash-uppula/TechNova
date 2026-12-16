"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function InvitationAcceptance() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const token = searchParams.get("token");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!token) {
      setError("The invitation link is missing its token.");
    }
  }, [token]);

  async function acceptInvitation() {
    if (!token) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/student-invitations/accept", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Unable to accept invitation.");
        return;
      }

      setMessage("Your invitation has been accepted!");

      router.refresh();
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (isPending) {
    return <p>Checking your account...</p>;
  }

  return (
    <section className="w-full space-y-5 rounded-xl border p-8 shadow-sm">
      <div>
        <h1 className="text-2xl font-bold">Join TestNova Institute</h1>
        <p className="mt-2 text-sm text-gray-600">
          You have received an invitation to join an institute as a student.
        </p>
      </div>

      {!token && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      {token && !session && (
        <div className="space-y-3">
          <p className="text-sm text-gray-700">
            Please log in using the email address that received this invitation.
          </p>

          <Link
            href={`/login?callbackURL=${encodeURIComponent(
              `/invitations/accept?token=${token}`,
            )}`}
            className="block rounded-lg bg-blue-600 px-4 py-3 text-center text-white hover:bg-blue-700"
          >
            Log in to continue
          </Link>

          <p className="text-sm text-gray-600">
            New to TestNova?{" "}
            <Link
              href={`/register?callbackURL=${encodeURIComponent(
                `/invitations/accept?token=${token}`,
              )}`}
              className="text-blue-600 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      )}

      {token && session && (
        <div className="space-y-4">
          <p className="text-sm text-gray-700">
            Signed in as <strong>{session.user.email}</strong>
          </p>

          {!session.user.emailVerified && (
            <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
              Please verify your email address before accepting this invitation.
            </p>
          )}

          {session.user.emailVerified && (
            <button
              onClick={acceptInvitation}
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Accepting..." : "Accept Invitation"}
            </button>
          )}
        </div>
      )}

      {message && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {message}
        </p>
      )}

      {error && token && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}
    </section>
  );
}
