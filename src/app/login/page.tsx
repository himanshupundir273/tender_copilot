import { AppShell } from "@/components/app-shell";
import { SignInForm } from "@/components/auth/sign-in-form";

export default function LoginPage() {
  return (
    <AppShell>
      <SignInForm />
    </AppShell>
  );
}
