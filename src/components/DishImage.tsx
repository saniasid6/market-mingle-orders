import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { dishPhoto } from "@/lib/menu-images";

/** Accurate dish photo, or a clearly labelled "photo coming soon" placeholder. */
export function DishImage({
  name,
  className,
  compact = false,
}: {
  name: string;
  className?: string;
  compact?: boolean;
}) {
  const src = dishPhoto(name);
  if (src)
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        width={1024}
        height={768}
        className={cn("h-full w-full object-cover", className)}
      />
    );
  return (
    <div
      role="img"
      aria-label={`Photo coming soon for ${name}`}
      className={cn(
        "flex h-full w-full flex-col items-center justify-center gap-1 border border-dashed border-primary/40 bg-secondary text-center text-primary",
        className,
      )}
    >
      <ImageOff className={compact ? "size-5" : "size-9"} />
      {compact ? (
        <span className="text-[9px] uppercase tracking-wider">No photo</span>
      ) : (
        <>
          <span className="text-xs font-semibold uppercase tracking-[0.2em]">Photo coming soon</span>
          <span className="px-4 text-xs text-muted-foreground">{name}</span>
        </>
      )}
    </div>
  );
}
