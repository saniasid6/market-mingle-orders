import { createFileRoute, notFound } from "@tanstack/react-router";
import { AdminManager } from "@/components/AdminManager";
import { AdminOrders } from "@/components/AdminOrders";
import { AdminReports } from "@/components/AdminReports";
import { isSection, management } from "@/lib/admin-data";
import { pageHead } from "@/lib/restaurant";
export const Route = createFileRoute("/_authenticated/admin/$section")({
  head: ({ params }) =>
    pageHead(
      `${isSection(params.section) ? management[params.section].title : params.section} management`,
      "Manage your RestaurantOS restaurant operations securely.",
    ),
  component: Section,
});
function Section() {
  const { section } = Route.useParams();
  if (section === "orders" || section === "kitchen")
    return <AdminOrders kitchen={section === "kitchen"} />;
  if (section === "reports") return <AdminReports />;
  if (!isSection(section)) throw notFound();
  return <AdminManager key={section} section={section} />;
}
