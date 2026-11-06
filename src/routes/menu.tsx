import { createFileRoute } from "@tanstack/react-router";
import { MenuGrid } from "@/components/MenuGrid";
import { menuOptions } from "@/lib/menu.functions";
import { pageHead } from "@/lib/restaurant";
export const Route = createFileRoute("/menu")({
  head: () =>
    pageHead(
      "The menu",
      "Discover freshly prepared Pakistani dishes, grills, breads and desserts.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(menuOptions),
  component: () => (
    <section className="page-wrap py-14">
      <p className="eyebrow">Made with care. Served with love.</p>
      <h1 className="mb-3 mt-3 text-5xl">Something for every craving.</h1>
      <p className="mb-10 text-muted-foreground">From our kitchen to your table.</p>
      <MenuGrid />
    </section>
  ),
});
