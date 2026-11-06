import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Leaf,
  ChefHat,
  Heart,
  Crown,
  UtensilsCrossed,
} from "lucide-react";
import hero from "@/assets/royal-dining-room.jpg";
import { Button } from "@/components/ui/button";
import { MenuGrid } from "@/components/MenuGrid";
import { pageHead } from "@/lib/restaurant";
import { menuOptions } from "@/lib/menu.functions";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "RestaurantOS",
      "Thoughtfully prepared food, welcoming spaces and moments worth sharing. Order your favourites or reserve your table.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(menuOptions),
  component: Home,
});
function Home() {
  return (
    <>
      <section className="relative min-h-[560px] overflow-hidden">
        <img
          src={hero}
          alt="Royal RestaurantOS dining room with burgundy velvet chairs, golden chandeliers and elegantly set tables"
          width={1600}
          height={912}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="hero-wash absolute inset-0" />
        <div className="page-wrap relative py-16 sm:py-20">
          <p className="eyebrow mb-6 flex items-center gap-2">
            <Crown className="size-4" /> The art of exceptional dining
          </p>
          <h1 className="hero-title max-w-xl">
            RestaurantOS
            <br />
            <span className="italic text-primary">Royally crafted.</span>
            <br />
            Beautifully served.
          </h1>
          <p className="mt-6 max-w-sm text-[15px] leading-7 text-muted-foreground">
            Thoughtfully made dishes, a warm welcome, and the simple joy of sharing a really good
            meal.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 px-6">
              <Link to="/menu">
                Explore the menu <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-12 bg-background/75 px-6">
              <Link to="/reservations">
                Reserve a table <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <p className="mt-7 flex items-center gap-2 text-xs text-muted-foreground">
            <UtensilsCrossed className="size-3.5 text-primary" /> Dine in · Take away · Delivered to
            you
          </p>
        </div>
      </section>
      <section className="border-y bg-secondary/45">
        <div className="page-wrap grid grid-cols-1 gap-5 py-6 text-sm sm:grid-cols-3">
          {[
            [ChefHat, "Fresh from our kitchen", "Prepared with passion, every time."],
            [Leaf, "Thoughtful ingredients", "Good food starts with good ingredients."],
            [Heart, "A little more hospitality", "For the everyday and the memorable."],
          ].map(([Icon, title, copy]) => {
            const C = Icon as typeof ChefHat;
            return (
              <div key={String(title)} className="flex items-center gap-4">
                <C className="size-6 shrink-0 text-secondary-foreground" />
                <div>
                  <p className="font-medium">{String(title)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{String(copy)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section className="page-wrap py-14">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">From the chef’s table</p>
            <h2 className="mt-2 text-4xl sm:text-5xl">The signature collection.</h2>
          </div>
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link to="/menu">
              View full menu <ArrowRight />
            </Link>
          </Button>
        </div>
        <MenuGrid featured />
        <Button asChild variant="outline" className="mt-6 w-full sm:hidden">
          <Link to="/menu">
            View full menu <ArrowRight />
          </Link>
        </Button>
      </section>
      <section className="bg-accent/60">
        <div className="page-wrap flex flex-col items-start justify-between gap-6 py-12 sm:flex-row sm:items-center">
          <div>
            <p className="eyebrow">Good company deserves a good table</p>
            <h2 className="mt-2 text-4xl">Let’s make an occasion of it.</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              A quiet dinner for two or a gathering with your favourite people.
            </p>
          </div>
          <Button asChild size="lg">
            <Link to="/reservations">
              Find your table <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
