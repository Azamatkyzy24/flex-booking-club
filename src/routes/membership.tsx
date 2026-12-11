import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loading, Page, Row, fmtDate } from "@/components/gym/format";
import { buyMembership, upgradeMembership, useGym } from "@/lib/store";
import { activeMembership, canUpgradeTo, money, upgradeCost, visitsLeft, visitsUsed, type Plan } from "@/lib/gym";
import { T, TP, tc } from "@/lib/i18n";

export const Route = createFileRoute("/membership")({
  head: () => ({ meta: [
    { title: "Membership — GymFlow" },
    { name: "description", content: "Buy a GymFlow membership (абонемент) or pay per visit." },
    { property: "og:title", content: "Membership — GymFlow" },
    { property: "og:description", content: "Choose a membership plan or book single visits." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: MembershipPage,
});

function MembershipPage() {
  const g = useGym();
  const [busy, setBusy] = useState<string | null>(null);
  if (!g) return <Loading />;
  const current = activeMembership(g);
  const plans = g.plans ?? [];

  const buy = async (p: Plan) => {
    if (busy) return;
    setBusy(p.id);
    try {
      await buyMembership(p.id);
      toast.success(T("{plan} membership activated: {n} visits.", { plan: tc(p.name), n: p.visits }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : T("Purchase failed.");
      toast.error(msg.includes("INSUFFICIENT_BALANCE") ? T("Insufficient funds. Please top up your wallet.") : T(msg));
    } finally { setBusy(null); }
  };

  const upgrade = async (p: Plan) => {
    if (busy) return;
    setBusy(p.id);
    try {
      await upgradeMembership(p.id);
      toast.success(T("Upgraded to {plan}. Your used visits were kept.", { plan: tc(p.name) }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : T("Upgrade failed.");
      toast.error(msg.includes("INSUFFICIENT_BALANCE") ? T("Insufficient funds. Please top up your wallet.") : T(msg));
    } finally { setBusy(null); }
  };

  return (
    <Page title={T("Membership")}>
      {current ? (
        <div className="bg-hero mb-8 rounded-3xl border border-border p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-2xl font-bold">{T("{plan} membership", { plan: tc(current.planName) })}</h2>
            <Badge>{T("Active")}</Badge>
          </div>
          <p className="mt-4 text-4xl font-bold">
            {visitsLeft(g, current)} <span className="text-lg font-semibold text-muted-foreground">{T("of {total} visits left", { total: current.visits })}</span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar"
            aria-valuemin={0} aria-valuemax={current.visits} aria-valuenow={visitsUsed(g, current.id)} aria-label={T("Visits used")}>
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (visitsUsed(g, current.id) / current.visits) * 100)}%` }} />
          </div>
          <Row k={T("Valid until")} v={fmtDate(current.expiresAt)} />
          <Row k={T("Paid")} v={money(current.price)} />
          <p className="mt-2 text-sm text-muted-foreground">
            {T("Pick “Use my membership” when you book a group class. A cancelled booking gives the visit back.")}{" "}
            <Link to="/workouts" className="font-semibold text-primary">{T("Browse workouts")}</Link>
          </p>
        </div>
      ) : (
        <p className="mb-8 rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
          {T("You have no active membership. You can still book single visits — pay a deposit now and the rest at reception.")}
        </p>
      )}

      <h2 className="mb-3 text-xl font-bold">{T("Membership plans")}</h2>
      {plans.length === 0 ? (
        <p className="text-muted-foreground">{T("No plans are available right now.")}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((p) => {
            const isCurrent = !!current && current.planName === p.name;
            const canUp = !!current && canUpgradeTo(current, p);
            const price = canUp ? upgradeCost(current, p) : p.price;
            const poor = g.balance < price;
            return (
              <article key={p.id} className="flex flex-col rounded-2xl border border-border bg-card p-6">
                <h3 className="text-xl font-bold">{tc(p.name)}</h3>
                <p className="mt-2 text-3xl font-bold">{money(p.price)}</p>
                <p className="text-sm text-muted-foreground">{T("{amount} per visit", { amount: money(p.price / p.visits) })}</p>
                <ul className="mt-4 space-y-2 text-sm">
                  <li className="flex gap-2"><Check className="h-4 w-4 text-primary" aria-hidden />{TP("{n} group-class visit|{n} group-class visits", p.visits)}</li>
                  <li className="flex gap-2"><Check className="h-4 w-4 text-primary" aria-hidden />{TP("Valid for {n} day|Valid for {n} days", p.days)}</li>
                  <li className="flex gap-2"><Check className="h-4 w-4 text-primary" aria-hidden />{T("Nothing to pay at reception")}</li>
                </ul>
                <div className="mt-auto flex flex-col pt-5">
                  {canUp ? (
                    <Button className="w-full" disabled={poor || busy !== null} onClick={() => upgrade(p)}>
                      {poor ? T("Top up your wallet") : busy === p.id ? T("Upgrading…") : T("Upgrade for {amount}", { amount: money(price) })}
                    </Button>
                  ) : (
                    <Button className="w-full" disabled={!!current || poor || busy !== null} onClick={() => buy(p)}>
                      {isCurrent ? T("Your current plan") : current ? T("Smaller than your plan") : poor ? T("Top up your wallet") : busy === p.id ? T("Buying…") : T("Buy for {amount}", { amount: money(p.price) })}
                    </Button>
                  )}
                  {canUp && <p className="mt-2 text-center text-xs text-muted-foreground">{T("{price} minus the {paid} you paid. Used visits are kept.", { price: money(p.price), paid: money(current.price) })}</p>}
                  {!current && poor && <Link to="/wallet" className="mt-2 text-center text-sm font-semibold text-primary">{T("Top up wallet")}</Link>}
                  {canUp && poor && <Link to="/wallet" className="mt-2 text-center text-sm font-semibold text-primary">{T("Top up wallet")}</Link>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <h2 className="mb-3 mt-10 text-xl font-bold">{T("Single visit")}</h2>
      <div className="rounded-2xl border border-border bg-card p-6">
        <p>{T("No commitment: book any class (group or personal training) and pay a deposit now from your wallet; the rest is paid at reception.")}</p>
        <p className="mt-2 text-sm text-muted-foreground">{T("Memberships cover group classes only. Personal training is always a single visit.")}</p>
        <Button asChild variant="outline" className="mt-4"><Link to="/workouts">{T("Book a single visit")}</Link></Button>
      </div>
    </Page>
  );
}
