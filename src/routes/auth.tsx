import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Crown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/restaurant";
export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead(
      "Your account",
      "Sign in to your RestaurantOS account. Restaurant management requires administrator authorization.",
    ),
  component: Auth,
});
function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  async function destination(id: string) {
    const { data } = await supabase.rpc("has_role", { _user_id: id, _role: "admin" });
    navigate({ to: data === true ? "/admin" : "/menu" });
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email")).trim(),
      password = String(fd.get("password"));
    try {
      if (mode === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user) await destination(data.user.id);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (error) throw error;
        if (data.session && data.user) await destination(data.user.id);
        else toast.success("Check your email to confirm your account, then sign in.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mx-auto max-w-md px-6 py-16">
      <div className="royal-rule mb-8 justify-center">
        <Crown className="size-8" />
      </div>
      <p className="eyebrow text-center">Welcome to RestaurantOS</p>
      <h1 className="mt-3 text-center text-5xl">
        {mode === "signin" ? "A royal welcome." : "Join our table."}
      </h1>
      <p className="mt-4 text-center text-sm leading-6 text-muted-foreground">
        {mode === "signin" ? "Sign in to your account." : "Create your customer account."} You can
        also order as a guest.
      </p>
      <form className="mt-9 space-y-5" onSubmit={submit}>
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input
            className="mt-2"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            className="mt-2"
            id="password"
            name="password"
            type="password"
            minLength={8}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
          />
        </div>
        <Button disabled={busy} className="h-11 w-full">
          {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
        </Button>
      </form>
      <Button
        variant="link"
        className="mt-5 w-full"
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
      >
        {mode === "signin" ? "New here? Create an account" : "Already a guest? Sign in"}
      </Button>
    </section>
  );
}
