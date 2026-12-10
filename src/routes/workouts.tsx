import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { searchSessions } from "@/lib/search";
import { SessionCard } from "@/components/gym/SessionCard";
import { Loading, Page } from "@/components/gym/format";
import { useGym } from "@/lib/store";
import { useT, type Key } from "@/lib/i18n";

export const Route = createFileRoute("/workouts")({
  head: () => ({ meta: [
    { title: "Browse Workouts — GymFlow" },
    { name: "description", content: "Browse group classes and personal training sessions and book a spot." },
    { property: "og:title", content: "Browse Workouts — GymFlow" },
    { property: "og:description", content: "Find and book your next workout session." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Workouts,
});

const chip = (on: boolean) =>
  `rounded-full border px-4 py-1.5 text-sm font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`;

function Workouts() {
  const g = useGym();
  const [type, setType] = useState("All");
  const [date, setDate] = useState("All");
  const [query, setQuery] = useState("");
  const { t: tr, date: fmt } = useT();
  if (!g) return <Loading />;
  const now = Date.now();
  const future = g.sessions.filter((s) => new Date(s.start).getTime() > now)
    .sort((a, b) => a.start.localeCompare(b.start));
  const dayKey = (iso: string) => new Date(iso).toDateString();
  const days = [...new Set(future.map((s) => dayKey(s.start)))];
  const list = searchSessions(
    future.filter((s) => (type === "All" || s.type === type) && (date === "All" || dayKey(s.start) === date)),
    query,
  );
  return (
    <Page title={tr("workouts.title")}>
      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr("workouts.search")} aria-label={tr("workouts.searchLabel")} className="pl-9" />
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {["All", "Group Class", "Personal Training"].map((t) => (
          <button key={t} className={chip(type === t)} onClick={() => setType(t)}>{t === "All" ? tr("workouts.all") : tr(`type.${t}` as Key)}</button>
        ))}
      </div>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {["All", ...days].map((d) => (
          <button key={d} className={`${chip(date === d)} shrink-0`} onClick={() => setDate(d)}>
            {d === "All" ? tr("workouts.anyDate") : fmt(new Date(d).toISOString(), { weekday: "short", month: "short", day: "numeric" })}
          </button>
        ))}
      </div>
      {list.length === 0 ? <p className="text-muted-foreground">{tr("workouts.none")}</p> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => <SessionCard key={s.id} s={s}
            booked={g.bookings.some((b) => b.sessionId === s.id && !b.cancelled)}
            waitlisted={g.waitlist?.includes(s.id) ?? false} />)}
        </div>
      )}
    </Page>
  );
}
