"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  instituteId: string;
  branchId: string;
  initialName: string;
  initialSlug: string;
};

export default function EditBranchForm({
  instituteId,
  branchId,
  initialName,
  initialSlug,
}: Props) {
  const router = useRouter();

  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(initialSlug);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `/api/institutes/${instituteId}/branches/${branchId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name, slug }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to update branch.");
        return;
      }

      router.refresh();
    } catch {
      setError("Unable to connect to TestNova.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
      <input
        value={name}
        onChange={(event) => {
          const value = event.target.value;
          setName(value);

          const generatedSlug = value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");

          setSlug(generatedSlug);
        }}
        required
        minLength={2}
        maxLength={100}
        aria-label="Branch name"
        className="w-full rounded-lg border p-2"
      />

      <input
        value={slug}
        onChange={(event) => setSlug(event.target.value)}
        required
        maxLength={60}
        pattern="[a-z0-9]+(-[a-z0-9]+)*"
        aria-label="Branch slug"
        className="w-full rounded-lg border p-2"
      />

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? "Saving..." : "Save Changes"}
      </button>
    </form>
  );
}
