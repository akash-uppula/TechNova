"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CompleteLessonButton({
  courseId,
  lessonId,
  completed,
}: {
  courseId: string;
  lessonId: string;
  completed: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function markCompleted() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/student/courses/${courseId}/lessons/${lessonId}/complete`,
        { method: "POST" },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Unable to update progress.");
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
    <div className="mt-6">
      {completed ? (
        <p className="font-semibold text-green-700">✓ Lesson Completed</p>
      ) : (
        <button
          type="button"
          onClick={markCompleted}
          disabled={loading}
          className="rounded-lg bg-blue-700 px-5 py-3 font-medium text-white disabled:opacity-50"
        >
          {loading ? "Saving..." : "Mark as Completed"}
        </button>
      )}

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
