import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/change-password-form";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold tracking-tight">Account</h1>
      <p className="mt-1 text-sm text-stone-500">
        Signed in as <span className="font-medium">@{user.username}</span>
      </p>

      <section className="surface mt-6 p-5">
        <h2 className="mb-4 font-semibold">Change password</h2>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
