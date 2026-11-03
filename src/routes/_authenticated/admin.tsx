import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Soulmate" },
      { name: "description", content: "Manage Soulmate products and orders." },
      { property: "og:title", content: "Admin — Soulmate" },
      { property: "og:description", content: "Manage Soulmate products and orders." },
      { name: "robots", content: "noindex" },
    ],
  }),
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.user.id, _role: "admin" });
    return { isAdmin: data === true };
  },
  component: AdminLayout,
});

function AdminLayout() {
  const { isAdmin, user } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (!isAdmin)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-3xl font-semibold">No access</h1>
        <p className="mt-3 text-muted-foreground">Signed in as {user.email}. This account doesn't have admin rights.</p>
        <Button className="mt-6" variant="outline" onClick={signOut}>Sign out</Button>
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <nav className="flex gap-2">
          <Button asChild variant="ghost" size="sm"><Link to="/admin" activeOptions={{ exact: true }} activeProps={{ className: "bg-accent" }}>Orders</Link></Button>
          <Button asChild variant="ghost" size="sm"><Link to="/admin/products" activeProps={{ className: "bg-accent" }}>Products</Link></Button>
        </nav>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="hidden sm:inline">{user.email}</span>
          <Button variant="outline" size="sm" onClick={signOut}>Sign out</Button>
        </div>
      </div>
      <Outlet />
    </div>
  );
}
