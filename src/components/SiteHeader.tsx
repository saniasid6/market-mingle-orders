import { Link } from "@tanstack/react-router";
import { Crown, ShoppingBag, Menu, X, ArrowUpRight, UserRound } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
export function SiteHeader() {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="page-wrap flex h-20 items-center justify-between gap-4">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-full border border-primary/40 bg-secondary text-primary">
            <Crown className="size-5" />
          </span>
          <span className="brand-name font-display text-3xl font-semibold text-primary">
            Restaurant<span className="text-primary">OS</span>
            <span className="ml-1 align-top font-sans text-[9px] text-primary">®</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-7 text-[13px] font-medium lg:flex">
          <Link to="/" activeOptions={{ exact: true }} activeProps={{ className: "text-primary" }}>
            Home
          </Link>
          <Link to="/menu" activeProps={{ className: "text-primary" }}>
            Our menu
          </Link>
          <Link to="/reservations" activeProps={{ className: "text-primary" }}>
            Reservations
          </Link>
          <Link to="/track" activeProps={{ className: "text-primary" }}>
            Track order
          </Link>
          <Link to="/contact" activeProps={{ className: "text-primary" }}>
            Our restaurant
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="icon">
            <Link to="/auth" aria-label="Your account" title="Your account">
              <UserRound />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon">
            <Link
              to="/cart"
              aria-label={`Your cart, ${count} items`}
              title="Your cart"
              className="relative"
            >
              <ShoppingBag />
              {count > 0 && (
                <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                  {count}
                </span>
              )}
            </Link>
          </Button>
          <Button asChild className="ml-2 hidden sm:inline-flex">
            <Link to="/reservations">
              Book a table <ArrowUpRight />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <nav className="page-wrap flex flex-col gap-4 border-t py-5 text-sm lg:hidden">
          {(
            [
              ["/", "Home"],
              ["/menu", "Our menu"],
              ["/reservations", "Reservations"],
              ["/track", "Track order"],
              ["/contact", "Our restaurant"],
              ["/admin", "Management"],
            ] as const
          ).map(([to, label]) => (
            <Link to={to} key={to} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
export function SiteFooter() {
  return (
    <footer className="mt-16 border-t bg-secondary/40">
      <div className="page-wrap grid gap-8 py-12 sm:grid-cols-3">
        <div>
          <Link to="/" className="brand-name font-display text-3xl font-semibold text-primary">
            Restaurant<span className="text-primary">OS</span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Good food. Warm company.
            <br />A little something to look forward to.
          </p>
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p className="mb-1 font-semibold">At your table</p>
          <Link to="/menu">Explore the menu</Link>
          <Link to="/reservations">Reserve a table</Link>
          <Link to="/track">Track your order</Link>
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p className="mb-1 font-semibold">RestaurantOS</p>
          <Link to="/contact">Our restaurant</Link>
          <Link to="/auth">Your account</Link>
          <Link to="/admin">
            Restaurant management <ArrowUpRight className="inline size-3" />
          </Link>
        </div>
      </div>
      <div className="page-wrap flex flex-wrap justify-between gap-3 border-t py-5 text-xs text-muted-foreground">
        <p>© {new Date().getFullYear()} RestaurantOS. All rights reserved.</p>
        <p>Made for moments around the table.</p>
      </div>
    </footer>
  );
}
