"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LessonForm({
  instituteId,
  courseId,
  moduleId,
}: {
  instituteId: string;
  courseId: string;
  moduleId: string;
}) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/institutes/${instituteId}/courses/${courseId}/modules/${moduleId}/lessons`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ title, content }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Unable to create lesson.");
        return;
      }

      setTitle("");
      setContent("");
      setSuccess("Lesson created successfully.");
      router.refresh();
    } catch {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 space-y-3 rounded-lg border bg-white p-4"
    >
      <h4 className="font-semibold">Add Lesson</h4>

      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        required
        maxLength={160}
        placeholder="Lesson title"
        className="w-full rounded-lg border px-3 py-2"
      />

      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        maxLength={20000}
        rows={5}
        placeholder="Lesson content"
        className="w-full rounded-lg border px-3 py-2"
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      {success && <p className="text-sm text-green-600">{success}</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading ? "Saving..." : "Add Lesson"}
      </button>
    </form>
  );
}
