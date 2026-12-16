"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteBranchButton({
  instituteId,
  branchId,
  branchName,
}: {
  instituteId: string;
  branchId: string;
  branchName: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${branchName}?`,
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/institutes/${instituteId}/branches/${branchId}`,
        { method: "DELETE" },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to delete branch.");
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
    <div className="mt-3">
      <button
        type="button"
        onClick={handleDelete}
        disabled={loading}
        className="rounded-lg border border-red-500 px-4 py-2 text-sm font-medium text-red-600 disabled:opacity-50"
      >
        {loading ? "Deleting..." : "Delete Branch"}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
