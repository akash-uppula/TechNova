"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type BranchOption = {
  id: string;
  name: string;
};

export default function StudentAdmissionForm({
  instituteId,
  branches,
}: {
  instituteId: string;
  branches: BranchOption[];
}) {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [branchId, setBranchId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(`/api/institutes/${instituteId}/students`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          branchId: branchId || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Student admission failed.");
        return;
      }

      setSuccess("Student enrolled successfully.");
      setEmail("");
      setBranchId("");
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
        <label htmlFor="studentEmail" className="mb-2 block font-medium">
          Registered Student Email
        </label>

        <input
          id="studentEmail"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          maxLength={254}
          placeholder="student@example.com"
          className="w-full rounded-lg border p-3"
        />
      </div>

      <div>
        <label htmlFor="studentBranch" className="mb-2 block font-medium">
          Assign Branch
        </label>

        <select
          id="studentBranch"
          value={branchId}
          onChange={(event) => setBranchId(event.target.value)}
          className="w-full rounded-lg border p-3"
        >
          <option value="">No branch assigned</option>

          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="text-sm text-green-700">
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
      >
        {loading ? "Enrolling..." : "Enroll Student"}
      </button>
    </form>
  );
}
