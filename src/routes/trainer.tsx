import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, CalendarClock, CalendarDays, ChevronDown, ChevronUp, Clock, ExternalLink, ListChecks, Plus, Star, Users } from "lucide-react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loading, Page, fmtDate } from "@/components/gym/format";
import { RatingValue, StarsStatic } from "@/components/gym/Stars";
import { TrainerPortrait } from "@/components/gym/TrainerLink";
import { StatCard, ratingOf } from "@/components/gym/trainer-ui";
import { trainersQuery, trainerPath, type Trainer } from "@/lib/catalog";
import { money, spotsLeft, type Session } from "@/lib/gym";
import { useGym } from "@/lib/store";
import {
  RESCHEDULE_MIN_NOTICE_HOURS, canReschedule, cancelTrainerWorkout, createTrainerWorkout, rescheduleTrainerWorkout, rescheduleWindow,
  rosterQuery, toLocalInput, trainerReviewsQuery, trainerStatsQuery, updateTrainerProfile, useTrainerId, type WorkoutStat,
} from "@/lib/trainer";
import { validateTrainerProfile } from "@/lib/profile";
import { T, TP, tc, tn } from "@/lib/i18n";

export const Route = createFileRoute("/trainer")({
  head: () => ({ meta: [{ title: "Trainer dashboard — GymFlow" }] }),
  component: TrainerPage,
});

const inputCls =
  "w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none";
const TABS = ["Overview", "Schedule", "Reviews", "Profile"] as const;
type Tab = typeof TABS[number];

function TrainerPage() {
  const { trainerId, isPending } = useTrainerId();
  if (isPending) return <Loading />;
  if (trainerId === null) {
    return <Page title={T("Trainer dashboard")}>
      <p className="text-muted-foreground">{T("Access denied. This page is for trainer accounts only.")}</p>
    </Page>;
  }
  return <Dashboard trainerId={trainerId} />;
}

function Dashboard({ trainerId }: { trainerId: number }) {
  const g = useGym();
  const { data: trainers } = useSuspenseQuery(trainersQuery);
  const stats = useQuery(trainerStatsQuery(trainerId));
  const [tab, setTab] = useState<Tab>("Overview");
  const t = trainers.find((x) => x.trainer_id === trainerId);
  if (!g || !t) return <Loading />;

  const now = Date.now();
  const mine = g.sessions.filter((s) => s.trainerId === trainerId && !s.cancelled);
  const upcoming = mine.filter((s) => new Date(s.start).getTime() > now).sort((a, b) => a.start.localeCompare(b.start));
  const past = mine.filter((s) => new Date(s.start).getTime() <= now).sort((a, b) => b.start.localeCompare(a.start));
  const statOf = (id: string) => stats.data?.find((x) => x.workoutId === id);
  const rating = ratingOf(g.sessions, trainerId);
  const booked = upcoming.reduce((n, s) => n + (statOf(s.id)?.booked ?? s.booked), 0);
  const waiting = upcoming.reduce((n, s) => n + (statOf(s.id)?.waitlisted ?? 0), 0);
  const firstName = tn(t.full_name).split(" ")[0];

  return <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 md:pb-12">
    <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-8">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
      <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
        <TrainerPortrait trainer={t} />
        <div className="flex-1">
          <p className="text-sm font-semibold text-primary">{T("Trainer dashboard")}</p>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">{T("Welcome back, {name}", { name: firstName ?? "" })}</h1>
          <p className="mt-1 text-muted-foreground">{tc(t.professional_title ?? t.specialty)}</p>
        </div>
        <Button asChild variant="outline"><Link to="/trainers/$slug" params={{ slug: trainerPath(t.trainer_id, t.slug) }}>
          {T("View public profile")} <ExternalLink className="h-4 w-4" aria-hidden /></Link></Button>
      </div>
    </section>

    <div role="tablist" aria-label={T("Trainer sections")} className="mt-6 flex flex-wrap gap-2">
      {TABS.map((x) => <Button key={x} role="tab" aria-selected={tab === x} size="sm" variant={tab === x ? "default" : "outline"}
        className="rounded-full" onClick={() => setTab(x)}>{T(x)}</Button>)}
    </div>

    <div className="mt-6">
      {tab === "Overview" && <Overview upcoming={upcoming} statOf={statOf} booked={booked} waiting={waiting}
        rating={rating} statsError={stats.isError} />}
      {tab === "Schedule" && <Schedule upcoming={upcoming} past={past} statOf={statOf} trainerId={trainerId} />}
      {tab === "Reviews" && <Reviews trainerId={trainerId} rating={rating} />}
      {tab === "Profile" && <ProfileForm key={t.trainer_id} trainer={t} />}
    </div>
  </main>;
}

/* ---------- Overview ---------- */
function Overview({ upcoming, statOf, booked, waiting, rating, statsError }: {
  upcoming: Session[]; statOf: (id: string) => WorkoutStat | undefined; booked: number; waiting: number;
  rating: { rating: number; count: number } | null; statsError: boolean;
}) {
  const next = upcoming[0];
  const today = upcoming.filter((s) => new Date(s.start).toDateString() === new Date().toDateString());
  return <div className="space-y-8">
    <section aria-label={T("Your numbers")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard icon={CalendarDays} value={upcoming.length} label={T("Upcoming workouts")} />
      <StatCard icon={Users} value={booked} label={T("Members booked")} />
      <StatCard icon={ListChecks} value={waiting} label={T("On waitlists")} />
      <StatCard icon={Star} value={rating ? rating.rating.toFixed(1) : T("New")} label={rating ? TP("{n} review|{n} reviews", rating.count) : T("No reviews yet")} />
    </section>
    {statsError && <p className="text-sm text-destructive">{T("Could not load booking numbers. Has the 0012 database update been run?")}</p>}

    {next ? <section className="rounded-2xl border border-primary/40 bg-primary/10 p-5">
      <p className="text-xs font-bold uppercase tracking-wider text-primary">{T("Next workout")}</p>
      <h2 className="mt-1 text-xl font-bold">{tc(next.name)}</h2>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Clock className="h-4 w-4" aria-hidden />{fmtDate(next.start)} · {T("{n} min", { n: next.duration })}</p>
      <ClassRow s={next} stat={statOf(next.id)} defaultOpen bare />
    </section> : <div className="rounded-2xl border border-dashed border-border p-8 text-center">
      <p className="font-bold">{T("No upcoming workouts")}</p>
      <p className="mt-1 text-sm text-muted-foreground">{T("Open the Schedule tab to add your next class.")}</p>
    </div>}

    <section>
      <h2 className="mb-3 text-xl font-bold">{T("Today")}</h2>
      {today.length ? <div className="space-y-3">{today.map((s) => <ClassRow key={s.id} s={s} stat={statOf(s.id)} />)}</div>
        : <p className="text-muted-foreground">{T("Nothing scheduled for today.")}</p>}
    </section>
  </div>;
}

/* ---------- Schedule ---------- */
function Schedule({ upcoming, past, statOf, trainerId }: {
  upcoming: Session[]; past: Session[]; statOf: (id: string) => WorkoutStat | undefined; trainerId: number;
}) {
  const [showForm, setShowForm] = useState(false);
  const [showPast, setShowPast] = useState(false);
  return <div className="space-y-8">
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{T("Upcoming workouts")}</h2>
        <Button size="sm" onClick={() => setShowForm((v) => !v)} aria-expanded={showForm}><Plus className="h-4 w-4" aria-hidden /> {T("New workout")}</Button>
      </div>
      {showForm && <NewWorkoutForm trainerId={trainerId} onDone={() => setShowForm(false)} />}
      {upcoming.length ? <div className="space-y-3">{upcoming.map((s) => <ClassRow key={s.id} s={s} stat={statOf(s.id)} />)}</div>
        : <p className="text-muted-foreground">{T("No upcoming workouts yet.")}</p>}
    </section>
    {past.length > 0 && <section>
      <Button variant="ghost" size="sm" onClick={() => setShowPast((v) => !v)} aria-expanded={showPast}>
        {T("Past workouts ({n})", { n: past.length })} {showPast ? <ChevronUp className="h-4 w-4" aria-hidden /> : <ChevronDown className="h-4 w-4" aria-hidden />}
      </Button>
      {showPast && <div className="mt-3 space-y-3">{past.slice(0, 15).map((s) => <ClassRow key={s.id} s={s} stat={statOf(s.id)} />)}</div>}
    </section>}
  </div>;
}

function ClassRow({ s, stat, defaultOpen = false, bare = false }: { s: Session; stat?: WorkoutStat | undefined; defaultOpen?: boolean; bare?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const booked = stat?.booked ?? s.booked;
  const pct = Math.min(100, Math.round((booked / Math.max(1, s.capacity)) * 100));
  const body = <>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {!bare && <><p className="font-bold">{tc(s.name)}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{fmtDate(s.start)} · {T("{n} min", { n: s.duration })}</p></>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={s.type === "Group Class" ? "secondary" : "default"}>{T(s.type)}</Badge>
        {(stat?.waitlisted ?? 0) > 0 && <Badge variant="outline">{T("{n} waiting", { n: stat?.waitlisted ?? 0 })}</Badge>}
        {spotsLeft(s) <= 0 && <Badge variant="destructive">{T("Full")}</Badge>}
      </div>
    </div>
    <div className="mt-3">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{T("{booked} / {capacity} booked", { booked, capacity: s.capacity })}</span>
        {stat && <span>{T("{amount} in deposits", { amount: money(stat.deposits) })}</span>}
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={T("Class fill")}>
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
    </div>
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
      <Button variant="ghost" size="sm" className="-ml-3" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {open ? T("Hide attendees") : T("Show attendees")} {open ? <ChevronUp className="h-4 w-4" aria-hidden /> : <ChevronDown className="h-4 w-4" aria-hidden />}
      </Button>
      {new Date(s.start).getTime() > Date.now() && <div className="flex flex-wrap items-center gap-2">
        <RescheduleWorkoutButton s={s} stat={stat} />
        <CancelWorkoutButton s={s} stat={stat} />
      </div>}
    </div>
    {open && <Roster workoutId={s.id} />}
  </>;
  return bare ? <div className="mt-2">{body}</div> : <div className="rounded-2xl border border-border bg-card p-4">{body}</div>;
}

function Roster({ workoutId }: { workoutId: string }) {
  const { data, isPending, isError } = useQuery(rosterQuery(workoutId));
  if (isPending) return <p className="text-sm text-muted-foreground">{T("Loading attendees…")}</p>;
  if (isError) return <p className="text-sm text-muted-foreground">{T("Attendees are not available right now.")}</p>;
  if (!data.length) return <p className="text-sm text-muted-foreground">{T("Nobody has booked yet.")}</p>;
  return <ul className="divide-y divide-border rounded-xl border border-border bg-background/40">
    {data.map((r, i) => <li key={r.bookingId} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
      <span><span className="mr-2 text-muted-foreground">{i + 1}.</span>{tn(r.name)}</span>
      <span className="text-xs text-muted-foreground">{T("booked {date}", { date: fmtDate(r.bookedAt) })}</span>
    </li>)}
  </ul>;
}

function RescheduleWorkoutButton({ s, stat }: { s: Session; stat?: WorkoutStat | undefined }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const booked = stat?.booked ?? s.booked;
  const waiting = stat?.waitlisted ?? 0;
  const deposits = stat?.deposits ?? 0;
  const { min, max, first, last } = rescheduleWindow(s.start);
  const allowed = canReschedule(s.start);

  const openDialog = (v: boolean) => {
    if (busy) return;
    setOpen(v);
    if (v) { // start the form on "next day, same time"
      const d = new Date(s.start); d.setDate(d.getDate() + 1);
      setWhen(toLocalInput(d));
    } else setReason("");
  };

  const confirm = async () => {
    const picked = new Date(when);
    if (!when || Number.isNaN(picked.getTime())) { toast.error(T("Pick the new date and time.")); return; }
    if (picked < first || picked > last) { toast.error(T("Choose a day between 1 and 7 days after the current one.")); return; }
    setBusy(true);
    try {
      const r = await rescheduleTrainerWorkout(s.id, picked.toISOString(), reason.trim());
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["trainer-stats"] }),
        qc.invalidateQueries({ queryKey: ["trainer-roster"] }),
      ]);
      toast.success(r.notified
        ? TP("Workout rescheduled. {n} member was asked to keep their spot or take a refund.|Workout rescheduled. {n} members were asked to keep their spot or take a refund.", r.notified)
        : T("Workout rescheduled."));
      setOpen(false); setReason("");
    } catch (err) { toast.error(T((err as Error).message)); }
    finally { setBusy(false); }
  };

  if (!allowed) {
    return <Button variant="outline" size="sm" disabled
      title={T("Workouts can only be rescheduled at least {hours} hours before they start. You can still cancel it.", { hours: RESCHEDULE_MIN_NOTICE_HOURS })}>
      <CalendarClock className="h-4 w-4" aria-hidden /> {T("Reschedule")}
    </Button>;
  }
  return <AlertDialog open={open} onOpenChange={openDialog}>
    <AlertDialogTrigger asChild>
      <Button variant="outline" size="sm"><CalendarClock className="h-4 w-4" aria-hidden /> {T("Reschedule")}</Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{T("Reschedule “{name}”?", { name: tc(s.name) })}</AlertDialogTitle>
        <AlertDialogDescription>
          {T("Now: {date}. Choose a day between 1 and 7 days later.", { date: fmtDate(s.start) })}{" "}
          {booked
            ? TP("{n} member is booked. They keep their spot and see a message asking if they want the new time or their deposit back ({amount} in total if everyone asks).|{n} members are booked. They keep their spot and see a message asking if they want the new time or their deposit back ({amount} in total if everyone asks).", booked, { amount: money(deposits) })
            : T("Nobody has booked yet.")}
          {waiting > 0 && " " + TP("{n} person on the waitlist will be removed and told they can join again.|{n} people on the waitlist will be removed and told they can join again.", waiting)}
          {" "}{T("You can reschedule a workout only once, at least {hours} hours before it starts.", { hours: RESCHEDULE_MIN_NOTICE_HOURS })}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div className="space-y-3">
        <div>
          <label htmlFor={`resched-when-${s.id}`} className="mb-1 block text-sm font-semibold">{T("New date and time")}</label>
          <input id={`resched-when-${s.id}`} type="datetime-local" className={inputCls} value={when} min={min} max={max}
            onChange={(e) => setWhen(e.target.value)} required />
        </div>
        <div>
          <label htmlFor={`resched-reason-${s.id}`} className="mb-1 block text-sm font-semibold">{T("Reason (optional, shown to members)")}</label>
          <textarea id={`resched-reason-${s.id}`} rows={2} maxLength={200} className={inputCls} value={reason}
            onChange={(e) => setReason(e.target.value)} placeholder={T("For example: the studio is closed that day")} />
        </div>
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={busy}>{T("Keep current time")}</AlertDialogCancel>
        <Button disabled={busy} onClick={confirm}>{busy ? T("Rescheduling…") : T("Reschedule workout")}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}

function CancelWorkoutButton({ s, stat }: { s: Session; stat?: WorkoutStat | undefined }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const booked = stat?.booked ?? s.booked;
  const waiting = stat?.waitlisted ?? 0;
  const deposits = stat?.deposits ?? 0;

  const confirm = async () => {
    setBusy(true);
    try {
      const r = await cancelTrainerWorkout(s.id, reason.trim());
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["trainer-stats"] }),
        qc.invalidateQueries({ queryKey: ["trainer-roster"] }),
      ]);
      toast.success(r.refunded
        ? TP("Workout cancelled. {n} member refunded {amount} in total.|Workout cancelled. {n} members refunded {amount} in total.", r.refunded, { amount: money(r.total) })
        : T("Workout cancelled."));
      setOpen(false);
    } catch (err) { toast.error(T((err as Error).message)); }
    finally { setBusy(false); }
  };

  return <AlertDialog open={open} onOpenChange={(v) => { if (busy) return; setOpen(v); if (!v) setReason(""); }}>
    <AlertDialogTrigger asChild>
      <Button variant="outline" size="sm" className="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive">
        <Ban className="h-4 w-4" aria-hidden /> {T("Cancel workout")}
      </Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{T("Cancel “{name}”?", { name: tc(s.name) })}</AlertDialogTitle>
        <AlertDialogDescription>
          {fmtDate(s.start)}.{" "}
          {booked
            ? TP("{n} member is booked. Their bookings will be cancelled automatically and each deposit refunded to their wallet ({amount} in total).|{n} members are booked. Their bookings will be cancelled automatically and each deposit refunded to their wallet ({amount} in total).", booked, { amount: money(deposits) })
            : T("Nobody has booked yet.")}
          {waiting > 0 && " " + TP("{n} person on the waitlist will be removed.|{n} people on the waitlist will be removed.", waiting)}
          {" "}{T("Everyone affected sees a message at the top of the site. This cannot be undone.")}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div>
        <label htmlFor={`cancel-reason-${s.id}`} className="mb-1 block text-sm font-semibold">{T("Reason (optional, shown to members)")}</label>
        <textarea id={`cancel-reason-${s.id}`} rows={2} maxLength={200} className={inputCls} value={reason}
          onChange={(e) => setReason(e.target.value)} placeholder={T("For example: the instructor is ill")} />
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={busy}>{T("Keep workout")}</AlertDialogCancel>
        <Button variant="destructive" disabled={busy} onClick={confirm}>{busy ? T("Cancelling…") : T("Yes, cancel workout")}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}

function NewWorkoutForm({ trainerId, onDone }: { trainerId: number; onDone: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ title: "", category: "Group Class" as "Group Class" | "Personal Training", start: "",
    duration: "60", capacity: "12", price: "15", deposit: "5", description: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.start) { toast.error(T("Pick a start date and time.")); return; }
    setBusy(true);
    try {
      await createTrainerWorkout({
        title: f.title, category: f.category, startIso: new Date(f.start).toISOString(), duration: Number(f.duration),
        capacity: Number(f.capacity), price: Number(f.price), deposit: Number(f.deposit), description: f.description,
      });
      await qc.invalidateQueries({ queryKey: ["trainer-stats", trainerId] });
      toast.success(T("Workout scheduled."));
      onDone();
    } catch (err) { toast.error(T((err as Error).message)); }
    finally { setBusy(false); }
  };

  return <form onSubmit={submit} className="mb-5 grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
    <Field label={T("Title")} id="w-title"><input id="w-title" className={inputCls} value={f.title} onChange={set("title")} placeholder={T("Morning HIIT")} required /></Field>
    <Field label={T("Type")} id="w-cat"><select id="w-cat" className={inputCls} value={f.category} onChange={set("category")}>
      <option value="Group Class">{T("Group Class")}</option><option value="Personal Training">{T("Personal Training")}</option></select></Field>
    <Field label={T("Start")} id="w-start"><input id="w-start" type="datetime-local" className={inputCls} value={f.start} onChange={set("start")} required /></Field>
    <Field label={T("Duration (minutes)")} id="w-dur"><input id="w-dur" type="number" min={15} max={240} className={inputCls} value={f.duration} onChange={set("duration")} /></Field>
    <Field label={T("Capacity")} id="w-cap"><input id="w-cap" type="number" min={1} max={50} className={inputCls} value={f.capacity} onChange={set("capacity")} /></Field>
    <Field label={T("Price ($)")} id="w-price"><input id="w-price" type="number" min={1} step="0.5" className={inputCls} value={f.price} onChange={set("price")} /></Field>
    <Field label={T("Deposit ($)")} id="w-dep"><input id="w-dep" type="number" min={0} step="0.5" className={inputCls} value={f.deposit} onChange={set("deposit")} /></Field>
    <Field label={T("Description (optional)")} id="w-desc" wide><textarea id="w-desc" rows={2} maxLength={500} className={inputCls} value={f.description} onChange={set("description")} /></Field>
    <div className="flex gap-2 sm:col-span-2">
      <Button type="submit" disabled={busy}>{busy ? T("Saving…") : T("Schedule workout")}</Button>
      <Button type="button" variant="ghost" onClick={onDone}>{T("Cancel")}</Button>
    </div>
  </form>;
}

function Field({ label, id, wide, children }: { label: string; id: string; wide?: boolean; children: React.ReactNode }) {
  return <div className={wide ? "sm:col-span-2" : ""}><label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>{children}</div>;
}

/* ---------- Reviews ---------- */
function Reviews({ trainerId, rating }: { trainerId: number; rating: { rating: number; count: number } | null }) {
  const { data, isPending, isError } = useQuery(trainerReviewsQuery(trainerId));
  return <section>
    <div className="mb-4 flex items-center gap-3">
      <h2 className="text-xl font-bold">{T("What members say")}</h2>
      {rating && <RatingValue rating={rating.rating} count={rating.count} />}
    </div>
    {isPending ? <p className="text-muted-foreground">{T("Loading reviews…")}</p>
      : isError ? <p className="text-muted-foreground">{T("Reviews are not available right now.")}</p>
      : data.length === 0 ? <p className="text-muted-foreground">{T("No reviews yet. They appear after members finish your classes.")}</p>
      : <ul className="grid gap-3 md:grid-cols-2">{data.map((r) => <li key={r.id} className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2"><StarsStatic value={r.rating} />
          <span className="text-xs text-muted-foreground">{tn(r.reviewer)} · {fmtDate(r.createdAt)}</span></div>
        <p className="mt-1 text-xs font-semibold text-primary">{tc(r.workout)}</p>
        {r.comment && <p className="mt-2 text-sm text-muted-foreground">{tc(r.comment)}</p>}
      </li>)}</ul>}
  </section>;
}

/* ---------- Profile ---------- */
function ProfileForm({ trainer }: { trainer: Trainer }) {
  const qc = useQueryClient();
  const [f, setF] = useState({
    title: trainer.professional_title ?? "", biography: trainer.biography ?? "", philosophy: trainer.philosophy ?? "",
    expertise: (trainer.expertise ?? []).join(", "), certifications: (trainer.certifications ?? []).join("\n"), photoUrl: trainer.photo_url ?? "",
  });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      title: f.title, biography: f.biography, philosophy: f.philosophy, photoUrl: f.photoUrl,
      expertise: f.expertise.split(",").map((x) => x.trim()).filter(Boolean),
      certifications: f.certifications.split("\n").map((x) => x.trim()).filter(Boolean),
    };
    const problem = validateTrainerProfile(input);
    if (problem) { toast.error(T(problem)); return; }
    setBusy(true);
    try {
      await updateTrainerProfile(input);
      await qc.invalidateQueries({ queryKey: ["trainers"] });
      toast.success(T("Profile saved."));
    } catch (err) { toast.error(T((err as Error).message)); }
    finally { setBusy(false); }
  };

  return <form onSubmit={save} className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
    <p className="text-sm text-muted-foreground sm:col-span-2">{T("This is what members see on your public profile. Write it in the language you want members to read.")}</p>
    <Field label={T("Professional title")} id="p-title"><input id="p-title" className={inputCls} maxLength={80} value={f.title} onChange={set("title")} /></Field>
    <Field label={T("Photo link (https://… or /trainers/photo.svg)")} id="p-photo"><input id="p-photo" className={inputCls} value={f.photoUrl} onChange={set("photoUrl")} /></Field>
    <Field label={T("About you")} id="p-bio" wide><textarea id="p-bio" rows={4} maxLength={1000} className={inputCls} value={f.biography} onChange={set("biography")} /></Field>
    <Field label={T("Training philosophy")} id="p-phil" wide><textarea id="p-phil" rows={2} maxLength={300} className={inputCls} value={f.philosophy} onChange={set("philosophy")} /></Field>
    <Field label={T("Areas of expertise (comma separated, up to 8)")} id="p-exp"><input id="p-exp" className={inputCls} value={f.expertise} onChange={set("expertise")} /></Field>
    <Field label={T("Certifications (one per line, up to 8)")} id="p-cert"><textarea id="p-cert" rows={3} className={inputCls} value={f.certifications} onChange={set("certifications")} /></Field>
    <div className="sm:col-span-2"><Button type="submit" disabled={busy}>{busy ? T("Saving…") : T("Save profile")}</Button></div>
  </form>;
}