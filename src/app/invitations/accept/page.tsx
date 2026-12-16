import { Suspense } from "react";
import InvitationAcceptance from "./invitation-acceptance";

export default function AcceptInvitationPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg items-center justify-center p-6">
      <Suspense
        fallback={
          <div className="rounded-xl border p-6">Loading invitation...</div>
        }
      >
        <InvitationAcceptance />
      </Suspense>
    </main>
  );
}
