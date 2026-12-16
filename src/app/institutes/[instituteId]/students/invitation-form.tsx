"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type BranchOption = {
  id: string;
  name: string;
};

export default function InvitationForm({
  instituteId,
  branches,
}: {
  instituteId: string;
  branches: BranchOption[];
}) {
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [branchId, setBranchId] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setInviteUrl("");
    setCopied(false);
    setLoading(true);

    try {
      const response = await fetch(
        `/api/institutes/${instituteId}/students/invitations`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            firstName,
            lastName,
            email,
            branchId: branchId || null,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to create invitation.");
        return;
      }

      setInviteUrl(data.inviteUrl);
      setFirstName("");
      setLastName("");
      setEmail("");
      setBranchId("");

      router.refresh();
    } catch {
      setError("Unable to connect to TestNova.");
    } finally {
      setLoading(false);
    }
  }

  async function copyInvitation() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
    } catch {
      setError("Unable to copy the link. Copy it manually.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="inviteFirstName" className="mb-2 block font-medium">
          First Name
        </label>
        <input
          id="inviteFirstName"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          required
          minLength={2}
          maxLength={100}
          className="w-full rounded-lg border p-3"
        />
      </div>

      <div>
        <label htmlFor="inviteLastName" className="mb-2 block font-medium">
          Last Name
        </label>
        <input
          id="inviteLastName"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
          maxLength={100}
          className="w-full rounded-lg border p-3"
        />
      </div>

      <div>
        <label htmlFor="inviteEmail" className="mb-2 block font-medium">
          Student Email
        </label>
        <input
          id="inviteEmail"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          maxLength={254}
          className="w-full rounded-lg border p-3"
        />
      </div>

      <div>
        <label htmlFor="inviteBranch" className="mb-2 block font-medium">
          Assign Branch
        </label>
        <select
          id="inviteBranch"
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

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
      >
        {loading ? "Creating invitation..." : "Create Invitation"}
      </button>

      {inviteUrl && (
        <div className="space-y-3 rounded-lg border border-green-300 p-4">
          <p className="font-semibold text-green-800">
            Invitation created successfully.
          </p>

          <p className="break-all text-sm">{inviteUrl}</p>

          <button
            type="button"
            onClick={copyInvitation}
            className="rounded-lg border px-4 py-2 text-sm font-medium"
          >
            {copied ? "Copied" : "Copy Invitation Link"}
          </button>

          <p className="text-xs text-gray-600">
            This link is a secret. Share it only with the intended student. It
            expires after seven days.
          </p>
        </div>
      )}
    </form>
  );
}
