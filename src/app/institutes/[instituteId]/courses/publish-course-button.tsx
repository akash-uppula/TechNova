"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PublishCourseButton({
  instituteId,
  courseId,
}: {
  instituteId: string;
  courseId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function publishCourse() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/institutes/${instituteId}/courses/${courseId}/publish`,
        { method: "PATCH" },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Unable to publish course.");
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
        onClick={publishCourse}
        disabled={loading}
        className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white disabled:opacity-50"
      >
        {loading ? "Publishing..." : "Publish"}
      </button>

      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
