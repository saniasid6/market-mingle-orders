import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Crown,
  LayoutDashboard,
  Utensils,
  Receipt,
  CalendarDays,
  Users,
  BarChart3,
  ChefHat,
  Package,
  UserRound,
  Grid2X2,
  LogOut,
  ArrowUpRight,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/restaurant";
export const Route = createFileRoute("/_authenticated/admin")({
  head: () =>
    pageHead(
      "Restaurant management",
      "Secure RestaurantOS administration for food, service, guests and revenue.",
    ),
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.user.id, _role: "admin" });
    return { isAdmin: data === true };
  },
  component: AdminLayout,
});
const links = [
  ["orders", "Orders", Receipt],
  ["kitchen", "Kitchen", ChefHat],
  ["menu", "Food menu", Utensils],
  ["categories", "Categories", Grid2X2],
  ["reservations", "Reservations", CalendarDays],
  ["tables", "Dining tables", Grid2X2],
  ["customers", "Guests", Users],
  ["staff", "Our team", UserRound],
  ["inventory", "Inventory", Package],
  ["reports", "Reports", BarChart3],
] as const;
function AdminLayout() {
  const { isAdmin, user } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  if (!isAdmin)
    return (
      <section className="page-wrap py-24 text-center">
        <Crown className="mx-auto mb-6 size-10 text-primary" />
        <h1 className="text-4xl">Management access only.</h1>
        <p className="mt-4 text-muted-foreground">
          Your account does not have administrator access.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <Button asChild variant="outline">
            <Link to="/">Visit the restaurant</Link>
          </Button>
          <Button onClick={signOut}>Sign out</Button>
        </div>
      </section>
    );
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[238px_1fr]">
      <div className="flex items-center justify-between border-b bg-sidebar px-5 py-4 lg:hidden">
        <Link to="/admin" className="flex items-center gap-2 font-display text-2xl text-primary">
          <Crown className="size-5" />
          RestaurantOS
        </Link>
        <Button
          variant="ghost"
          size="icon"
          aria-label={open ? "Close management navigation" : "Open management navigation"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>
      <aside
        className={`${open ? "flex" : "hidden"} flex-col border-r bg-sidebar px-5 py-7 lg:sticky lg:top-0 lg:flex lg:h-screen`}
      >
        <Link
          to="/admin"
          className="mb-2 flex items-center gap-2.5 font-display text-3xl text-primary"
        >
          <Crown className="size-6" />
          RestaurantOS
        </Link>
        <p className="mb-10 pl-9 text-[10px] text-muted-foreground">THE ROYAL COLLECTION</p>
        <p className="mb-3 text-[10px] text-muted-foreground">RESTAURANT MANAGEMENT</p>
        <nav className="space-y-1">
          <Button asChild variant="ghost" className="w-full justify-start">
            <Link
              to="/admin"
              activeOptions={{ exact: true }}
              activeProps={{ className: "bg-sidebar-accent text-primary" }}
              onClick={() => setOpen(false)}
            >
              <LayoutDashboard />
              Overview
            </Link>
          </Button>
          {links.map(([section, label, Icon]) => (
            <Button key={section} asChild variant="ghost" className="w-full justify-start">
              <Link
                to="/admin/$section"
                params={{ section }}
                activeProps={{ className: "bg-sidebar-accent text-primary" }}
                onClick={() => setOpen(false)}
              >
                <Icon />
                {label}
              </Link>
            </Button>
          ))}
        </nav>
        <div className="mt-auto border-t pt-6">
          <Button asChild variant="outline" className="w-full">
            <Link to="/">
              Visit restaurant <ArrowUpRight />
            </Link>
          </Button>
          <Button
            variant="ghost"
            className="mt-2 w-full justify-start text-muted-foreground"
            onClick={signOut}
          >
            <LogOut />
            Sign out
          </Button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex h-16 items-center justify-between border-b px-5 sm:px-8">
          <p className="text-xs text-muted-foreground">
            RestaurantOS <span className="mx-2 text-primary">/</span> Management
          </p>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">{user.email}</span>
            <span className="flex size-8 items-center justify-center rounded-full border border-primary/40 bg-secondary text-primary">
              <Crown className="size-4" />
            </span>
          </div>
        </header>
        <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 lg:px-10">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
