import { useEffect, useState } from "react";
import { RescheduleDialog } from "@/components/gym/RescheduleDialog";
import { createFileRoute, Link } from "@tanstack/react-router";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loading, Page, Row, StatusBadge, fmtDate } from "@/components/gym/format";
import { cancelBookingDb, useGym } from "@/lib/store";
import { canCancel, canCancelAnytime, canReview, money, reviewOf, statusOf, CANCEL_HOURS } from "@/lib/gym";
import { TrainerLink } from "@/components/gym/TrainerLink";
import { MyReview, ReviewForm } from "@/components/gym/ReviewForm";
import { RatingValue } from "@/components/gym/Stars";
import { T, tc } from "@/lib/i18n";

export const Route = createFileRoute("/bookings/$id")({
  head: () => ({ meta: [
    { title: "Booking Details — GymFlow" },
    { name: "description", content: "Your booking QR code and payment details for reception." },
    { property: "og:title", content: "Booking Details — GymFlow" },
    { property: "og:description", content: "Show this QR code at GymFlow reception." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Detail,
});

function Detail() {
  const { id } = Route.useParams();
  const g = useGym();
  const [now, setNow] = useState(Date.now());
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!g) return <Loading />;
  const b = g.bookings.find((x) => x.id === id);
  const s = b && g.sessions.find((x) => x.id === b.sessionId);
  if (!b || !s) return <Page title={T("Booking not found")}><Link to="/bookings" className="text-primary">{T("Back to bookings")}</Link></Page>;
  const st = statusOf(b, s);
  const review = reviewOf(g, b.id);
  // true = more than CANCEL_HOURS left, so the deposit is refunded
  const refundable = canCancel(b, s, now);
  const viaMembership = b.visitType === "membership";

  const cancel = async () => {
    if (cancelling || !canCancelAnytime(b, s)) return;
    const refundNow = canCancel(b, s);
    if (
      !viaMembership && !refundNow &&
      !window.confirm(T("The deposit ({amount}) will NOT be refunded. Cancel anyway?", { amount: money(b.deposit) }))
    ) return;
    setCancelling(true);
    try {
      await cancelBookingDb(b.id);
      toast.success(
        viaMembership
          ? T("Booking cancelled. The visit was returned to your membership.")
          : refundNow
          ? T("Booking cancelled. {amount} refunded to your wallet.", { amount: money(b.deposit) })
          : T("Booking cancelled. The deposit was not refunded."),
      );
    } catch (e) {
      toast.error(e instanceof Error ? T(e.message) : T("Could not cancel."));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Page title={T("Booking details")}>
      <div className="grid gap-6 md:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center rounded-2xl border border-border bg-card p-6">
          <div className={`rounded-xl bg-foreground p-4 ${st !== "upcoming" ? "opacity-40" : ""}`}>
            <QRCodeSVG value={b.code} size={200} />
          </div>
          <p className="mt-3 font-mono text-sm font-bold">BK-{b.id}</p>
          <p className="text-xs text-muted-foreground">{T("Show this at reception")}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-2xl font-bold">{tc(s.name)}</h2>
            <StatusBadge status={st} />
          </div>
          {s.description && <p className="mb-2 text-muted-foreground">{tc(s.description)}</p>}
          <Row k={T("Booking ID")} v={`BK-${b.id}`} />
          <Row k={T("Type")} v={T(s.type)} />
          <Row k={T("Trainer")} v={<TrainerLink session={s} />} />
          <Row k={T("Date & time")} v={`${fmtDate(s.start)} · ${T("{n} min", { n: s.duration })}`} />
          <Row k={T("Visit type")} v={viaMembership ? T("Membership visit") : T("Single visit")} />
          {viaMembership ? (
            <Row k={T("Paid")} v={T("Included in your membership")} />
          ) : (
            <>
              <Row k={T("Total price")} v={money(b.total)} />
              <Row k={T("Deposit paid")} v={money(b.deposit)} />
              {st !== "cancelled" && (
                <Row k={T("Remaining at reception")} v={money(b.total - b.deposit)} strong />
              )}
            </>
          )}
          {s.rating != null && !!s.reviewCount && <Row k={T("Course rating")} v={<RatingValue rating={s.rating} count={s.reviewCount} />} />}
          {st === "upcoming" && canCancelAnytime(b, s, now) && (
            <>
              {!viaMembership && !refundable && (
                <p className="mt-4 text-sm text-destructive">
                  {b.refundLocked
                    ? T("Refund eligibility was lost during rescheduling.")
                    : T("{hours}h or less before start.", { hours: CANCEL_HOURS })}
                  {" "}{T("You can still cancel, but the deposit ({amount}) will not be refunded.", { amount: money(b.deposit) })}
                </p>
              )}
              <RescheduleDialog bookingId={b.id} />
              <Button variant={refundable || viaMembership ? "destructive" : "outline"} className="mt-4" onClick={cancel} disabled={cancelling}>
                {T("Cancel booking")}
              </Button>
            </>
          )}
          {review ? <MyReview review={review} />
            : canReview(b, s, false) && <ReviewForm bookingId={b.id} sessionName={tc(s.name)} />}
        </div>
      </div>
    </Page>
  );
}