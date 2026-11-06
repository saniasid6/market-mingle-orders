import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/restaurant";
import interior from "@/assets/royal-dining-room.jpg";
export const Route = createFileRoute("/contact")({
  head: () => pageHead("Our restaurant", "Discover RestaurantOS dining and plan your next meal."),
  component: () => (
    <section className="page-wrap py-14">
      <p className="eyebrow">Welcome to RestaurantOS</p>
      <h1 className="mt-3 text-5xl">There’s always a place for you.</h1>
      <p className="mt-5 max-w-xl leading-7 text-muted-foreground">
        Gather over Pakistani favourites, charcoal-grilled dishes and freshly baked breads. Join us
        at the table, pick up your favourites, or have them delivered.
      </p>
      <img
        src={interior}
        alt="Our welcoming restaurant dining room"
        width={1600}
        height={912}
        loading="lazy"
        className="mt-10 aspect-[21/9] w-full rounded-lg object-cover"
      />
      <div className="mt-10 grid gap-8 sm:grid-cols-3">
        <div>
          <h2 className="text-3xl">At your table</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Dine in, take away, and delivery.
          </p>
        </div>
        <div>
          <h2 className="text-3xl">Plan a visit</h2>
          <Button asChild variant="link" className="mt-2 px-0">
            <Link to="/reservations">
              Request your table <ArrowUpRight />
            </Link>
          </Button>
        </div>
        <div>
          <h2 className="text-3xl">Your favourites</h2>
          <Button asChild variant="link" className="mt-2 px-0">
            <Link to="/menu">
              Explore the food menu <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  ),
});
