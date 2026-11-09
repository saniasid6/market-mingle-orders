import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Crown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/restaurant";
import {
  friendlyAuthError,
  isLeakedPassword,
  LEAKED_PASSWORD_MESSAGE,
  newPasswordSchema,
} from "@/lib/auth-schema";

export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Choose a new password", "Set a new password for your RestaurantOS account."),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    supabase.auth.getSession().then(({ data: s }) => s.session && setReady(true));
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password") ?? "");
    const p = newPasswordSchema.safeParse(password);
    if (!p.success) return setError(p.error.issues[0]?.message ?? "Please check your details.");
    if (password !== String(fd.get("confirm") ?? "")) return setError("Passwords do not match.");
    setBusy(true);
    if (await isLeakedPassword(password)) {
      setBusy(false);
      return setError(LEAKED_PASSWORD_MESSAGE);
    }
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(friendlyAuthError(error.message));
    toast.success("Your password has been updated.");
    navigate({ to: "/", replace: true });
  }

  return (
    <section className="mx-auto max-w-md px-5 py-12 sm:px-6 sm:py-16">
      <div className="royal-rule mb-8 justify-center">
        <Crown className="size-8" />
      </div>
      <h1 className="text-center text-4xl sm:text-5xl">New password.</h1>
      {!ready ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Open this page from the reset link in your email.{" "}
          <Link to="/auth" className="text-primary underline">
            Request a new link
          </Link>
        </p>
      ) : (
        <form className="mt-8 space-y-5" onSubmit={submit} noValidate>
          {error && (
            <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <div>
            <Label htmlFor="password">New password</Label>
            <PasswordInput id="password" name="password" autoComplete="new-password" required />
          </div>
          <div>
            <Label htmlFor="confirm">Confirm new password</Label>
            <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required />
          </div>
          <Button disabled={busy} className="h-11 w-full">
            {busy && <Loader2 className="animate-spin" />}
            {busy ? "Saving…" : "Update password"}
          </Button>
        </form>
      )}
    </section>
  );
}
