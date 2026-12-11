import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loading, Page, Row, fmtDate } from "@/components/gym/format";
import { bookSession, refreshGym, useGym } from "@/lib/store";
import { depositOf, membershipFor, money, spotsLeft, visitsLeft, CANCEL_HOURS } from "@/lib/gym";
import { TrainerLink } from "@/components/gym/TrainerLink";
import { CourseReviews } from "@/components/gym/CourseReviews";
import { RatingValue } from "@/components/gym/Stars";
import { T, tc } from "@/lib/i18n";

export const Route = createFileRoute("/book/$id")({
  head: () => ({ meta: [
    { title: "Confirm Booking — GymFlow" },
    { name: "description", content: "Review workout details and pay your deposit to confirm." },
    { property: "og:title", content: "Confirm Booking — GymFlow" },
    { property: "og:description", content: "Review and confirm your GymFlow booking." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Book,
});

function Book() {
  const { id } = Route.useParams();
  const g = useGym();
  const nav = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [choice, setChoice] = useState<"single" | "membership" | null>(null);
  if (!g) return <Loading />;
  const s = g.sessions.find((x) => x.id === id);
  if (!s) return <Page title={T("Session not found")}><Link to="/workouts" className="text-primary">{T("Back to workouts")}</Link></Page>;
  const mem = membershipFor(g, s);
  // a member who has a usable membership gets it pre-selected; otherwise only the single visit exists
  const useMem = mem.ok && choice !== "single";
  const dep = useMem ? 0 : depositOf(s);
  const insufficient = g.balance < dep;

  const confirm = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const bookingId = await bookSession(s.id, useMem);
      toast.success(T("Booking confirmed! Your QR code is ready."));
      nav({ to: "/bookings/$id", params: { id: String(bookingId) } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : T("Booking failed.");
      if (msg.includes("NO_VISITS_LEFT") || msg.includes("NO_ACTIVE_MEMBERSHIP") || msg.includes("MEMBERSHIP_")) {
        setError(T("Your membership cannot be used for this class. Choose a single visit instead."));
        void refreshGym();
      } else if (msg.includes("SESSION_FULL")) {
        setError(T("Sorry, this class just filled up"));
        void refreshGym(); // pull the fresh spots count
      } else if (msg.includes("INSUFFICIENT_BALANCE")) {
        setError(T("Insufficient funds. Please top up your wallet."));
      } else {
        setError(T(msg));
      }
    }
    finally { setBusy(false); }
  };

  return (
    <Page title={T("Confirm your booking")}>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6">
          <Badge>{T(s.type)}</Badge>
          <h2 className="mt-3 text-2xl font-bold">{tc(s.name)}</h2>
          {s.description && <p className="mt-2 text-muted-foreground">{tc(s.description)}</p>}
          <Row k={T("Trainer")} v={<TrainerLink session={s} />} />
          <Row k={T("Date & time")} v={fmtDate(s.start)} />
          <Row k={T("Duration")} v={T("{n} min", { n: s.duration })} />
          <Row k={T("Available spots")} v={T("{left} of {total}", { left: spotsLeft(s), total: s.capacity })} />
          {s.rating != null && !!s.reviewCount && <Row k={T("Rating")} v={<RatingValue rating={s.rating} count={s.reviewCount} />} />}
        </div>
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="mb-2 font-bold">{T("How do you want to attend?")}</h3>
          <div className="mb-4 grid gap-2" role="radiogroup" aria-label={T("Visit type")}>
            <label className={`cursor-pointer rounded-xl border p-3 ${!useMem ? "border-primary bg-primary/10" : "border-border"}`}>
              <input type="radio" name="visit" className="sr-only" checked={!useMem} onChange={() => setChoice("single")} />
              <span className="font-semibold">{T("Single visit")}</span>
              <span className="block text-sm text-muted-foreground">{T("Pay a {amount} deposit now, the rest at reception.", { amount: money(depositOf(s)) })}</span>
            </label>
            <label className={`rounded-xl border p-3 ${mem.ok ? "cursor-pointer" : "opacity-60"} ${useMem ? "border-primary bg-primary/10" : "border-border"}`}>
              <input type="radio" name="visit" className="sr-only" disabled={!mem.ok} checked={useMem} onChange={() => setChoice("membership")} />
              <span className="font-semibold">{T("Use my membership")}</span>
              <span className="block text-sm text-muted-foreground">
                {mem.ok
                  ? T("{plan}: {left} of {total} visits left. Nothing to pay.", { plan: tc(mem.membership.planName), left: visitsLeft(g, mem.membership), total: mem.membership.visits })
                    : <>{T(mem.reason)}{s.type === "Group Class" && <> <Link to="/membership" className="font-semibold text-primary underline">{T("See plans")}</Link></>}</>}
              </span>
            </label>
          </div>
          <h3 className="mb-2 font-bold">{T("Payment breakdown")}</h3>
          <Row k={T("Total price")} v={useMem ? T("Included in membership") : money(s.price)} />
          {useMem ? (
            <Row k={T("Paid now")} v={money(0)} strong />
          ) : (
            <>
              <Row k={T("Deposit ({pct}%) — paid now", { pct: s.depositPct })} v={money(dep)} strong />
              <Row k={T("Remaining — pay at reception")} v={money(s.price - dep)} />
            </>
          )}
          <div className="my-3 border-t border-border" />
          <Row k={T("Wallet balance")} v={money(g.balance)} />
          <Row k={T("Balance after booking")} v={insufficient ? "—" : money(g.balance - dep)} />
          {(error || insufficient) && (
            <p role="alert" className="mt-3 rounded-lg bg-destructive/15 p-3 text-sm font-semibold text-destructive">
              {error || T("Insufficient funds. Please top up your wallet.")}
              {(insufficient || error === T("Insufficient funds. Please top up your wallet.")) && <> <Link to="/wallet" className="underline">{T("Top up")}</Link></>}
            </p>
          )}
          <Button
            className="mt-4 h-12 w-full text-base font-bold disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
            onClick={confirm}
            disabled={busy || insufficient}
          >
            {insufficient ? T("Top up your wallet to book") : useMem ? T("Confirm with membership") : T("Pay {amount} deposit & confirm", { amount: money(dep) })}
          </Button>

          <p className="mt-3 text-xs text-muted-foreground">
            {useMem
              ? T("Cancel any time before the class starts and the visit returns to your membership.")
              : T("Free cancellation up to {hours} hours before start — deposit refunded to your wallet. Demo payment only.", { hours: CANCEL_HOURS })}
          </p>
        </div>
      </div>
      <CourseReviews workoutId={s.id} />
    </Page>
  );
}
