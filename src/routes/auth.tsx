import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Crown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/restaurant";
import { emailSchema, friendlyAuthError, newPasswordSchema } from "@/lib/auth-schema";

type Mode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup" } =>
    s["mode"] === "signup" ? { mode: "signup" } : {},
  head: () =>
    pageHead(
      "Sign in or create an account",
      "Sign in or create your RestaurantOS customer account. Guests can also order without an account.",
    ),
  component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<Mode>(search.mode ?? "signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function switchMode(m: Mode) {
    setMode(m);
    setError(null);
    setNotice(null);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const fd = new FormData(e.currentTarget);
    const emailRes = emailSchema.safeParse(String(fd.get("email") ?? ""));
    if (!emailRes.success) return setError(emailRes.error.issues[0]?.message ?? "Please check your details.");
    const email = emailRes.data;
    const password = String(fd.get("password") ?? "");

    if (mode === "signup") {
      const p = newPasswordSchema.safeParse(password);
      if (!p.success) return setError(p.error.issues[0]?.message ?? "Please check your details.");
      if (password !== String(fd.get("confirm") ?? ""))
        return setError("Passwords do not match.");
    } else if (mode === "signin" && !password) {
      return setError("Please enter your password.");
    }

    setBusy(true);
    try {
      if (mode === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const { data: isAdmin } = await supabase.rpc("has_role", {
          _user_id: data.user.id,
          _role: "admin",
        });
        toast.success("Welcome back!");
        navigate({ to: isAdmin === true ? "/admin" : "/", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        // Existing confirmed email: backend returns a user with no identities.
        if (data.user && (data.user.identities?.length ?? 0) === 0)
          throw new Error("User already registered");
        if (data.session) {
          toast.success("Account created. Welcome!");
          navigate({ to: "/", replace: true });
        } else {
          setNotice(
            `Account created! We sent a confirmation link to ${email}. Open it to activate your account, then sign in.`,
          );
          setMode("signin");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice(`If an account exists for ${email}, a password reset link is on its way.`);
      }
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : ""));
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === "signin" ? "A royal welcome." : mode === "signup" ? "Join our table." : "Reset password.";
  const label =
    mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link";

  return (
    <section className="mx-auto max-w-md px-5 py-12 sm:px-6 sm:py-16">
      <div className="royal-rule mb-8 justify-center">
        <Crown className="size-8" />
      </div>
      <p className="eyebrow text-center">Welcome to RestaurantOS</p>
      <h1 className="mt-3 text-center text-4xl sm:text-5xl">{title}</h1>
      <p className="mt-4 text-center text-sm leading-6 text-muted-foreground">
        {mode === "forgot"
          ? "Enter your email and we'll send you a link to choose a new password."
          : "You can also order as a guest without an account."}
      </p>

      {mode !== "forgot" && (
        <div className="mt-8 grid grid-cols-2 rounded-md border border-primary/30 p-1" role="tablist">
          {(["signin", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={`rounded px-3 py-2 text-sm font-medium transition-colors ${mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-primary"}`}
            >
              {m === "signin" ? "Sign in" : "Sign up"}
            </button>
          ))}
        </div>
      )}

      <form className="mt-7 space-y-5" onSubmit={submit} noValidate>
        {error && (
          <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="rounded-md border border-primary/40 bg-primary/10 px-4 py-3 text-sm text-foreground">
            {notice}
          </p>
        )}
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input className="mt-2" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        {mode !== "forgot" && (
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              {mode === "signin" && (
                <button
                  type="button"
                  className="text-xs text-primary hover:underline"
                  onClick={() => switchMode("forgot")}
                >
                  Forgot password?
                </button>
              )}
            </div>
            <PasswordInput
              id="password"
              name="password"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              required
            />
            {mode === "signup" && (
              <p className="mt-2 text-xs text-muted-foreground">
                At least 8 characters with a letter and a number. Common or previously leaked
                passwords (like "Password123") are rejected for your safety.
              </p>
            )}
          </div>
        )}
        {mode === "signup" && (
          <div>
            <Label htmlFor="confirm">Confirm password</Label>
            <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required />
          </div>
        )}
        <Button disabled={busy} className="h-11 w-full">
          {busy && <Loader2 className="animate-spin" />}
          {busy ? "Please wait…" : label}
        </Button>
      </form>
      {mode === "forgot" && (
        <Button variant="link" className="mt-5 w-full" onClick={() => switchMode("signin")}>
          Back to sign in
        </Button>
      )}
    </section>
  );
}
