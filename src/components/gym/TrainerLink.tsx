import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { trainerPath, type Trainer } from "@/lib/catalog";
import type { Session } from "@/lib/gym";
import { tn } from "@/lib/i18n";

export function TrainerLink({ session }: { session: Session }) {
  return <Link to="/trainers/$slug" params={{ slug: trainerPath(session.trainerId ?? session.trainer.toLowerCase().replace(/[^a-z0-9]+/g, "-"), session.trainerSlug) }}
    className="transition-colors hover:text-primary hover:underline focus-visible:text-primary">{tn(session.trainer)}</Link>;
}

export function TrainerPortrait({ trainer, large = false }: { trainer: Trainer; large?: boolean }) {
  const [broken, setBroken] = useState(false);
  const size = large ? "h-32 w-32 text-5xl sm:h-40 sm:w-40" : "h-20 w-20 text-2xl";
  const ring = "ring-4 ring-primary/30";
  if (trainer.photo_url && !broken) {
    // object-top keeps faces in frame when a photo is not square
    return <img src={trainer.photo_url} alt={tn(trainer.full_name)} loading="lazy" decoding="async" onError={() => setBroken(true)}
      className={`${size} ${ring} shrink-0 rounded-full object-cover object-top`} />;
  }
  // No photo (or it failed to load): gradient avatar, a slightly different shade for every trainer.
  const hue = 200 + ((trainer.trainer_id * 47) % 120);
  const initials = tn(trainer.full_name).split(" ").map((n) => n[0]).join("").slice(0, 2);
  return (
    <div role="img" aria-label={tn(trainer.full_name)}
      style={{ backgroundImage: `linear-gradient(135deg, oklch(0.89 0.21 128), oklch(0.62 0.16 ${hue}))` }}
      className={`${size} ${ring} flex shrink-0 items-center justify-center rounded-full font-display font-bold text-primary-foreground`}>
      {initials}
    </div>
  );
}
