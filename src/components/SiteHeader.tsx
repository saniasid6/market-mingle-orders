import { Link } from "@tanstack/react-router";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="font-display text-2xl font-semibold">RestaurantOS</Link>
        <nav className="flex items-center gap-5 text-sm">
          <Link to="/" className="hover:text-primary">Menu</Link>
          <Link to="/admin" className="hover:text-primary">Admin</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted-foreground">
        © {new Date().getFullYear()} RestaurantOS
      </div>
    </footer>
  );
}
