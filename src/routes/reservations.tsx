import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { CalendarDays, CheckCircle2, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/restaurant";
import interior from "@/assets/royal-dining-room.jpg";
export const Route = createFileRoute("/reservations")({
  head: () =>
    pageHead("Reserve a table", "Request your table for a memorable meal at RestaurantOS."),
  component: Reservations,
});
function Reservations() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError("");
    const at = new Date(`${fd.get("date")}T${fd.get("time")}`);
    if (!Number.isFinite(at.getTime()) || at.getTime() <= Date.now()) {
      setError("Please choose a future date and time.");
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("create_reservation", {
        _data: {
          name: String(fd.get("name")),
          phone: String(fd.get("phone")),
          email: String(fd.get("email") ?? ""),
          party_size: Number(fd.get("party_size")),
          reserved_at: at.toISOString(),
          notes: String(fd.get("notes") ?? ""),
        },
      });
      if (error) throw error;
      if (
        data &&
        typeof data === "object" &&
        !Array.isArray(data) &&
        typeof data["reference"] === "string"
      )
        setReference(data["reference"]);
      else throw new Error("Reservation response could not be read.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send your reservation.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="page-wrap py-14">
      <div className="grid gap-12 lg:grid-cols-2">
        <div>
          <p className="eyebrow">A place for your people</p>
          <h1 className="mt-3 text-5xl">
            Your table.
            <br />
            <span className="italic text-primary">Your moment.</span>
          </h1>
          <p className="mb-8 mt-5 max-w-sm leading-7 text-muted-foreground">
            From a spontaneous dinner to something worth celebrating, we’d love to have you.
          </p>
          <img
            src={interior}
            alt="Burgundy velvet seating in our royal dining room"
            loading="lazy"
            width={1600}
            height={912}
            className="aspect-[4/3] w-full rounded-lg object-cover"
          />
        </div>
        <div className="pt-4">
          {reference ? (
            <div className="py-16 text-center">
              <CheckCircle2 className="mx-auto size-10 text-success" />
              <h2 className="mt-6 text-4xl">We have your request.</h2>
              <p className="mt-5">
                Reference: <strong>{reference}</strong>
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                Your reservation is pending restaurant confirmation.
              </p>
              <Button variant="outline" className="mt-6" onClick={() => setReference("")}>
                Make another reservation
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-5">
              <h2 className="mb-6 flex items-center gap-3 text-3xl">
                <CalendarDays className="size-6 text-primary" />
                Reserve your table
              </h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {[
                  ["name", "Full name", "text"],
                  ["phone", "Phone number", "tel"],
                ].map(([id, label, type]) => (
                  <div key={id}>
                    <Label htmlFor={id}>{label}</Label>
                    <Input
                      id={id}
                      name={id}
                      type={type}
                      className="mt-2"
                      required
                      minLength={id === "name" ? 2 : 7}
                      maxLength={id === "name" ? 100 : 20}
                    />
                  </div>
                ))}
              </div>
              <div>
                <Label htmlFor="email">
                  Email <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input id="email" name="email" type="email" className="mt-2" />
              </div>
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <Label htmlFor="date">Date</Label>
                  <Input id="date" name="date" type="date" className="mt-2" required />
                </div>
                <div>
                  <Label htmlFor="time">Time</Label>
                  <Input id="time" name="time" type="time" className="mt-2" required />
                </div>
              </div>
              <div>
                <Label htmlFor="party_size">Number of guests</Label>
                <Input
                  id="party_size"
                  name="party_size"
                  type="number"
                  min={1}
                  max={30}
                  defaultValue={2}
                  className="mt-2"
                  required
                />
              </div>
              <div>
                <Label htmlFor="notes">
                  Anything special? <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Textarea
                  id="notes"
                  name="notes"
                  className="mt-2"
                  maxLength={500}
                  placeholder="Celebrations, dietary needs, or seating preferences"
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button className="h-11 w-full" disabled={busy}>
                {busy ? "Sending request…" : "Request a table"}
                <ArrowUpRight />
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                All reservations are subject to restaurant confirmation.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
