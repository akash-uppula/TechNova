"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Branch = {
  id: string;
  name: string;
};

export default function CourseForm({
  instituteId,
  branches,
}: {
  instituteId: string;
  branches: Branch[];
}) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [branchId, setBranchId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/institutes/${instituteId}/courses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          code,
          description,
          branchId: branchId || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Unable to create course.");
        return;
      }

      setSuccess("Course created successfully!");
      setTitle("");
      setCode("");
      setDescription("");
      setBranchId("");

      router.refresh();
    } catch {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Course title *</label>
        <input
          required
          maxLength={150}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="w-full rounded-lg border px-4 py-3"
          placeholder="Example: First Year Mathematics"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Course code *</label>
        <input
          required
          maxLength={40}
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          className="w-full rounded-lg border px-4 py-3"
          placeholder="Example: MATH101"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Description</label>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="w-full rounded-lg border px-4 py-3"
          rows={3}
          placeholder="Describe this course..."
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Assign branch</label>
        <select
          value={branchId}
          onChange={(event) => setBranchId(event.target.value)}
          className="w-full rounded-lg border px-4 py-3"
        >
          <option value="">All institute branches</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
        >
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-700 px-5 py-3 font-medium text-white disabled:opacity-50"
      >
        {loading ? "Creating..." : "Create Course"}
      </button>
    </form>
  );
}
