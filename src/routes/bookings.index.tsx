import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Loading, Page, StatusBadge, fmtDate } from "@/components/gym/format";
import { useGym } from "@/lib/store";
import { money, reviewOf, statusOf, CANCEL_HOURS, type BookingStatus } from "@/lib/gym";
import { TrainerLink } from "@/components/gym/TrainerLink";
import { StarsStatic } from "@/components/gym/Stars";
import { useT } from "@/lib/i18n";
import { tc } from "@/lib/i18n";

export const Route = createFileRoute("/bookings/")({
  head: () => ({ meta: [
    { title: "My Bookings — GymFlow" },
    { name: "description", content: "Your upcoming, completed and cancelled GymFlow bookings." },
    { property: "og:title", content: "My Bookings — GymFlow" },
    { property: "og:description", content: "Manage your GymFlow bookings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Bookings,
});

function Bookings() {
  const g = useGym();
  const [tab, setTab] = useState<BookingStatus>("upcoming");
  const { t } = useT();
  if (!g) return <Loading />;
  const rows = g.bookings.map((b) => {
    const s = g.sessions.find((x) => x.id === b.sessionId);
    return s ? [{ b, s, st: statusOf(b, s) }] : [];
  }).flat();
  const list = rows.filter((r) => r.st === tab);
  return (
    <Page title={t("bookings.title")}>
      <p className="mb-4 rounded-xl border border-border bg-card p-3 text-sm text-muted-foreground">
        <b className="text-foreground">{t("bookings.cancelTitle")}</b> {t("bookings.cancelText", { hours: CANCEL_HOURS })}
      </p>
      <p className="mb-4 rounded-xl border border-border bg-card p-3 text-sm text-muted-foreground">
        <b className="text-foreground">{t("bookings.rescheduleTitle")}</b> {t("bookings.rescheduleText")}
      </p>
      <div className="mb-4 flex gap-2">
        {(["upcoming", "completed", "cancelled"] as const).map((st) => (
          <button key={st} onClick={() => setTab(st)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === st ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
            {t(`status.${st}`)} ({rows.filter((r) => r.st === st).length})
          </button>
        ))}
      </div>
      {list.length === 0 ? <p className="text-muted-foreground">{t("bookings.none")}</p> : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map(({ b, s, st }) => (
            <article key={b.id}
              className="rounded-2xl border border-border bg-card p-5 hover:border-primary">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-lg font-bold"><Link to="/bookings/$id" params={{ id: b.id }} className="hover:text-primary">{tc(s.name)}</Link></p>
                  <p className="text-sm text-muted-foreground">{fmtDate(s.start)} · <TrainerLink session={s} /></p>
                </div>
                <StatusBadge status={st} />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                {b.visitType === "membership" ? (
                  <>
                    <div><p className="text-muted-foreground">{t("bookings.visit")}</p><p className="font-bold">{t("bookings.membership")}</p></div>
                    <div><p className="text-muted-foreground">{t("bookings.paid")}</p><p className="font-bold">{money(0)}</p></div>
                    <div><p className="text-muted-foreground">{t("bookings.dueAtGym")}</p><p className="font-bold text-primary">{money(0)}</p></div>
                  </>
                ) : (
                  <>
                    <div><p className="text-muted-foreground">{t("bookings.total")}</p><p className="font-bold">{money(b.total)}</p></div>
                    <div><p className="text-muted-foreground">{t("bookings.depositPaid")}</p><p className="font-bold">{money(b.deposit)}</p></div>
                    <div><p className="text-muted-foreground">{t("bookings.dueAtGym")}</p><p className="font-bold text-primary">{money(b.total - b.deposit)}</p></div>
                  </>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <Link to="/bookings/$id" params={{ id: b.id }} className="text-sm font-semibold text-primary hover:underline">{t("bookings.view")}</Link>
                {st === "completed" && (reviewOf(g, b.id)
                  ? <span className="flex items-center gap-2 text-sm text-muted-foreground">{t("bookings.yourRating")} <StarsStatic value={reviewOf(g, b.id)!.rating} /></span>
                  : <Link to="/bookings/$id" params={{ id: b.id }} className="text-sm font-semibold text-primary hover:underline">{t("bookings.rate")}</Link>)}
              </div>
            </article>
          ))}
        </div>
      )}
    </Page>
  );
}
