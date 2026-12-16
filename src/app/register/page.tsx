import { Suspense } from "react";
import RegisterForm from "./register-form";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          <p>Loading registration form...</p>
        </main>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
