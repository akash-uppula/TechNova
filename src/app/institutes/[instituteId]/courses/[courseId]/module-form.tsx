"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ModuleForm({
  instituteId,
  courseId,
}: {
  instituteId: string;
  courseId: string;
}) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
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
        `/api/institutes/${instituteId}/courses/${courseId}/modules`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title,
            description,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Unable to create module.");
        return;
      }

      setTitle("");
      setDescription("");
      setSuccess("Module created successfully.");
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
      className="space-y-4 rounded-xl border bg-white p-6"
    >
      <h2 className="text-lg font-semibold">Add Course Module</h2>

      <div>
        <label className="mb-1 block text-sm font-medium">Module Title</label>

        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={160}
          placeholder="Example: Introduction to the Subject"
          className="w-full rounded-lg border px-3 py-2"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Description</label>

        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={2000}
          rows={3}
          placeholder="Describe what students will learn in this module."
          className="w-full rounded-lg border px-3 py-2"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {success && <p className="text-sm text-green-600">{success}</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-700 px-5 py-2 font-medium text-white disabled:opacity-50"
      >
        {loading ? "Creating..." : "Create Module"}
      </button>
    </form>
  );
}
