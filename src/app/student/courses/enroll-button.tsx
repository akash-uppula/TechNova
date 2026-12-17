"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function EnrollButton({
  instituteId,
  courseId,
}: {
  instituteId: string;
  courseId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function enroll() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/institutes/${instituteId}/courses/${courseId}/enroll`,
        { method: "POST" },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Unable to enroll.");
        return;
      }

      router.refresh();
    } catch {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={enroll}
        disabled={loading}
        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading ? "Enrolling..." : "Enroll Now"}
      </button>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
