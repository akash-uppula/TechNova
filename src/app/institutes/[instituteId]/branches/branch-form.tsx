"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BranchForm({ instituteId }: { instituteId: string }) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function updateName(value: string) {
    setName(value);

    setSlug(
      value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`/api/institutes/${instituteId}/branches`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, slug }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to create branch.");
        return;
      }

      setName("");
      setSlug("");
      router.refresh();
    } catch {
      setError("Unable to connect to TestNova.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="branchName" className="mb-2 block font-medium">
          Branch Name
        </label>
        <input
          id="branchName"
          value={name}
          onChange={(event) => updateName(event.target.value)}
          required
          minLength={2}
          maxLength={100}
          placeholder="Hyderabad Branch"
          className="w-full rounded-lg border p-3"
        />
      </div>

      <div>
        <label htmlFor="branchSlug" className="mb-2 block font-medium">
          Branch Slug
        </label>
        <input
          id="branchSlug"
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          required
          maxLength={60}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          placeholder="hyderabad-branch"
          className="w-full rounded-lg border p-3"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
      >
        {loading ? "Creating..." : "Add Branch"}
      </button>
    </form>
  );
}
