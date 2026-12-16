"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewInstitutePage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleNameChange(value: string) {
    setName(value);

    const generatedSlug = value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    setSlug(generatedSlug);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch("/api/institutes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, slug }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Institute creation failed.");
        return;
      }

      setSuccess("Institute created successfully!");
      setName("");
      setSlug("");

      router.refresh();
    } catch {
      setError("Unable to connect to TestNova. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="mb-2 text-2xl font-bold">Create Your Institute</h1>

      <p className="mb-6 text-gray-600">
        Register your institute on TestNova. You will automatically become its
        owner.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="name" className="mb-2 block font-medium">
            Institute Name
          </label>

          <input
            id="name"
            value={name}
            onChange={(event) => handleNameChange(event.target.value)}
            required
            minLength={2}
            maxLength={100}
            className="w-full rounded-lg border p-3"
            placeholder="Example Coaching Institute"
          />
        </div>

        <div>
          <label htmlFor="slug" className="mb-2 block font-medium">
            Institute URL Slug
          </label>

          <input
            id="slug"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            required
            maxLength={60}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            className="w-full rounded-lg border p-3"
            placeholder="example-coaching-institute"
          />

          <p className="mt-1 text-sm text-gray-500">
            Use lowercase letters, numbers, and hyphens.
          </p>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {success && <p className="text-sm text-green-700">{success}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create Institute"}
        </button>
      </form>
    </main>
  );
}
