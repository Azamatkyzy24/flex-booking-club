import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loading, Page, fmtDate } from "@/components/gym/format";
import { topUpWallet, useGym } from "@/lib/store";
import { money } from "@/lib/gym";
import { useT, type Key } from "@/lib/i18n";
import { tc } from "@/lib/i18n";

export const Route = createFileRoute("/wallet")({
  head: () => ({ meta: [
    { title: "Wallet — GymFlow" },
    { name: "description", content: "Your GymFlow wallet balance and transaction history." },
    { property: "og:title", content: "Wallet — GymFlow" },
    { property: "og:description", content: "Top up and track your GymFlow wallet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: WalletPage,
});

function WalletPage() {
  const g = useGym();
  const { t, msg } = useT();
  if (!g) return <Loading />;
  const txType = (type: string) => (["topup", "deposit", "refund", "membership"].includes(type) ? t(`tx.${type}` as Key) : type);
  const add = async (n: number) => {
    try { await topUpWallet(n); toast.success(t("wallet.added", { amount: money(n) })); }
    catch (e) { toast.error(e instanceof Error ? msg(e.message) : t("wallet.failed")); }
  };
  return (
    <Page title={t("wallet.title")}>
      <div className="bg-hero mb-8 rounded-3xl border border-border p-6">
        <p className="text-sm text-muted-foreground">{t("wallet.balance")}</p>
        <p className="text-4xl font-bold">{money(g.balance)}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {[20, 50, 100].map((n) => <Button key={n} onClick={() => add(n)}>{t("wallet.topUp", { amount: money(n) })}</Button>)}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{t("wallet.demo")}</p>
      </div>
      <h2 className="mb-3 text-xl font-bold">{t("wallet.history")}</h2>
      <div className="divide-y divide-border rounded-2xl border border-border bg-card">
        {g.txs.map((tx) => (
          <div key={tx.id} className="flex items-center justify-between p-4">
            <div>
              <p className="font-semibold">{tx.label.split(" · ").map((part) => tc(part)).join(" · ")}</p>
              <p className="text-xs text-muted-foreground">{txType(tx.type)} · {fmtDate(tx.date)}</p>
            </div>
            <p className={`font-bold ${tx.amount < 0 ? "text-destructive" : "text-primary"}`}>
              {tx.amount < 0 ? "−" : "+"}{money(Math.abs(tx.amount))}
            </p>
          </div>
        ))}
      </div>
    </Page>
  );
}
