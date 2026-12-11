import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loading, Page, fmtDate } from "@/components/gym/format";
import { supabase } from "@/integrations/supabase/client";
import { refreshGym } from "@/lib/store";
import { AdminStats } from "@/components/gym/AdminStats";
import { T, tc, tn } from "@/lib/i18n";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin — GymFlow" }] }),
  component: AdminPage,
});

// The generated Supabase types don't know about the new admin_* functions yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

function workoutLabel(w: Row | null | undefined, id: number) {
  return tc(w?.title ?? w?.name ?? w?.class_name) || T("Workout #{id}", { id });
}

function AdminPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [bookings, setBookings] = useState<Row[]>([]);
  const [waitlist, setWaitlist] = useState<Row[]>([]);
  const [log, setLog] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [sessions, setSessions] = useState<Row[]>([]);
  const [editing, setEditing] = useState<Row | null>(null);

  const load = useCallback(async () => {
    const [b, w, l, ss] = await Promise.all([
      db
        .from("bookings")
        .select("*, members(full_name,email), workouts(*)")
        .eq("status", "upcoming")
        .order("booked_at", { ascending: false }),
      db
        .from("waitlist")
        .select("*, members(full_name,email), workouts(*)")
        .order("created_at", { ascending: true }),
      db.from("audit_log").select("*").order("created_at", { ascending: false }).limit(20),
      db
        .from("workouts")
        .select("*, trainers(full_name)")
        .is("cancelled_at", null)
        .gt("start_time", new Date().toISOString())
        .order("start_time", { ascending: true }),
    ]);
    if (b.error) toast.error(b.error.message); else setBookings(b.data ?? []);
    if (w.error) toast.error(w.error.message); else setWaitlist(w.data ?? []);
    if (l.error) toast.error(l.error.message); else setLog(l.data ?? []);
    if (ss.error) toast.error(ss.error.message); else setSessions(ss.data ?? []);
  }, []);

  useEffect(() => {
    (async () => {
      const { data, error } = await db.rpc("is_admin");
      const ok = !error && data === true;
      setAllowed(ok);
      if (ok) await load();
    })();
  }, [load]);

  const run = async (call: () => Promise<{ error: { message: string } | null }>, okMsg: string) => {
    setBusy(true);
    try {
      const { error } = await call();
      if (error) toast.error(T(error.message));
      else toast.success(okMsg);
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (allowed === null) return <Loading />;
  if (!allowed) {
    return (
      <Page title={T("Admin")}>
        <p className="text-muted-foreground">{T("Access denied. This page is for administrators only.")}</p>
      </Page>
    );
  }

  // Group the waitlist by workout; position = order of created_at
  const groups = new Map<number, Row[]>();
  for (const w of waitlist) {
    const list = groups.get(w.workout_id) ?? [];
    list.push(w);
    groups.set(w.workout_id, list);
  }

  return (
    <Page title={T("Admin")}>
      <div className="mb-8">
        {editing ? (
          <SessionForm
            key={editing.workout_id}
            workout={editing}
            hasBookings={bookings.some((b) => b.workout_id === editing.workout_id)}
            onDone={() => { setEditing(null); void load(); }}
          />
        ) : showForm ? (
          <SessionForm onDone={() => { setShowForm(false); void load(); }} />
        ) : (
          <Button onClick={() => setShowForm(true)}>+ {T("Create session")}</Button>
        )}
      </div>

      <AdminStats />

      <h2 className="mb-3 text-xl font-bold">{T("Upcoming sessions")}</h2>
      {sessions.length === 0 && <p className="mb-8 text-muted-foreground">{T("No upcoming sessions.")}</p>}
      <div className="mb-8 divide-y divide-border rounded-2xl border border-border bg-card">
        {sessions.map((w) => {
          const taken = bookings.filter((b) => b.workout_id === w.workout_id).length;
          return (
            <div key={w.workout_id} className="flex items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold">{workoutLabel(w, w.workout_id)}</p>
                <p className="text-xs text-muted-foreground">
                  {w.trainers?.full_name ? tn(w.trainers.full_name) : T("Trainer {id}", { id: w.trainer_id })} · {T(w.category)} · {fmtDate(w.start_time)} ·{" "}
                  {T("{booked}/{capacity} booked", { booked: taken, capacity: w.capacity })} · ${w.price}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => { setShowForm(false); setEditing(w); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              >
                {T("Edit")}
              </Button>
            </div>
          );
        })}
      </div>

      <h2 className="mb-3 text-xl font-bold">{T("Waitlist")}</h2>
      {groups.size === 0 && <p className="mb-8 text-muted-foreground">{T("Waitlist is empty.")}</p>}
      <div className="mb-8 space-y-4">
        {[...groups.entries()].map(([workoutId, entries]) => (
          <div key={workoutId} className="rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border p-4">
              <p className="font-semibold">{workoutLabel(entries[0]?.workouts, workoutId)}</p>
              <Button
                size="sm"
                disabled={busy}
                onClick={() =>
                  run(
                    () => db.rpc("admin_promote_waitlist", { p_workout_id: workoutId }),
                    T("Promotion run finished."),
                  )
                }
              >
                {T("Promote now")}
              </Button>
            </div>
            <div className="divide-y divide-border">
              {entries.map((e, i) => (
                <div key={e.waitlist_id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-semibold">
                      #{i + 1} · {e.members?.full_name ? tn(e.members.full_name) : T("Member {id}", { id: e.member_id })}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {e.members?.email} · {T("joined {date}", { date: fmtDate(e.created_at) })}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () => db.rpc("admin_remove_from_waitlist", { p_waitlist_id: e.waitlist_id }),
                        T("Removed from waitlist."),
                      )
                    }
                  >
                    {T("Remove")}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <h2 className="mb-3 text-xl font-bold">{T("Upcoming bookings")}</h2>
      {bookings.length === 0 && <p className="mb-8 text-muted-foreground">{T("No upcoming bookings.")}</p>}
      <div className="mb-8 divide-y divide-border rounded-2xl border border-border bg-card">
        {bookings.map((b) => (
          <div key={b.booking_id} className="flex items-center justify-between p-4">
            <div>
              <p className="font-semibold">{workoutLabel(b.workouts, b.workout_id)}</p>
              <p className="text-xs text-muted-foreground">
                {b.members?.full_name ? tn(b.members.full_name) : T("Member {id}", { id: b.member_id })} · {b.members?.email} ·{" "}
                {T("booked {date}", { date: fmtDate(b.booked_at) })}
              </p>
            </div>
            <Button
              size="sm"
              variant="destructive"
              disabled={busy}
              onClick={() => {
                if (!window.confirm(T("Cancel this booking and refund the member?"))) return;
                run(
                  () => db.rpc("admin_cancel_booking", { p_booking_id: b.booking_id }),
                  T("Booking cancelled. Next person on the waitlist was promoted if possible."),
                );
              }}
            >
              {T("Cancel")}
            </Button>
          </div>
        ))}
      </div>

      <h2 className="mb-3 text-xl font-bold">{T("Recent activity")}</h2>
      <div className="divide-y divide-border rounded-2xl border border-border bg-card">
        {log.map((l) => (
          <div key={l.log_id} className="p-4">
            <p className="font-semibold">{l.action}</p>
            <p className="text-xs text-muted-foreground">
              {l.details} · {fmtDate(l.created_at)}
            </p>
          </div>
        ))}
      </div>
    </Page>
  );
}

const inputCls =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none";

function Field({ label, id, wide, children }: { label: string; id: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      {children}
    </div>
  );
}

/** "yyyy-MM-ddTHH:mm" in the browser's own time zone, the format <input type="datetime-local"> needs. */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Create a session (no `workout`) or edit an upcoming one. */
function SessionForm({ workout, hasBookings = false, onDone }: { workout?: Row; hasBookings?: boolean; onDone: () => void }) {
  const [trainers, setTrainers] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const editing = !!workout;
  const [f, setF] = useState({
    trainerId: workout ? String(workout.trainer_id) : "",
    title: workout?.title ?? "",
    category: workout?.category ?? "Group Class",
    start: workout ? toLocalInput(workout.start_time) : "",
    duration: workout ? String(workout.duration_minutes) : "60",
    capacity: workout ? String(workout.capacity) : "1",
    price: workout ? String(workout.price) : "10",
    deposit: workout ? String(workout.deposit_amount) : "5",
    description: workout?.description ?? "",
  });
  // With bookings, members already paid for the time, type and price: only title, description and capacity may change.
  const locked = editing && hasBookings;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    (async () => {
      const { data, error } = await db.from("trainers").select("trainer_id, full_name").order("full_name");
      if (error) { toast.error(T(error.message)); return; }
      setTrainers(data ?? []);
      if (data?.length && !editing) setF((p) => ({ ...p, trainerId: String(data[0].trainer_id) }));
    })();
  }, [editing]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.start) { toast.error(T("Pick a start date and time.")); return; }
    setBusy(true);
    try {
      const args = {
        p_title: f.title, p_category: f.category,
        p_start: new Date(f.start).toISOString(), p_duration: Number(f.duration),
        p_capacity: Number(f.capacity), p_price: Number(f.price), p_deposit: Number(f.deposit),
        p_description: f.description || null,
      };
      const { error } = editing
        ? await db.rpc("admin_update_workout", { p_workout_id: workout.workout_id, ...args })
        : await db.rpc("admin_create_workout", { p_trainer_id: Number(f.trainerId), ...args });
      if (error) throw new Error(error.message);
      await refreshGym(); // so the change shows up on the Workouts page
      toast.success(editing ? T("Session updated.") : T("Session created."));
      onDone();
    } catch (err) {
      toast.error(T((err as Error).message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
      {editing && (
        <p className="text-sm font-semibold sm:col-span-2">
          {T("Edit session #{id}", { id: workout.workout_id })}
          {locked && (
            <span className="mt-1 block text-xs font-normal text-muted-foreground">
              {T("This session has bookings, so only the title, description and capacity can change. To change the time, cancel the bookings first or ask the trainer to reschedule.")}
            </span>
          )}
        </p>
      )}
      <Field label={T("Title")} id="s-title">
        <input id="s-title" className={inputCls} value={f.title} onChange={set("title")} placeholder={T("Morning HIIT")} required />
      </Field>
      <Field label={T("Trainer")} id="s-trainer">
        <select id="s-trainer" className={inputCls} value={f.trainerId} onChange={set("trainerId")} required disabled={editing}>
          {trainers.map((t) => (
            <option key={t.trainer_id} value={t.trainer_id}>{tn(t.full_name)}</option>
          ))}
        </select>
      </Field>
      <Field label={T("Type")} id="s-cat">
        <select id="s-cat" className={inputCls} value={f.category} onChange={set("category")} disabled={locked}>
          <option value="Group Class">{T("Group Class")}</option>
          <option value="Personal Training">{T("Personal Training")}</option>
        </select>
      </Field>
      <Field label={T("Start")} id="s-start">
        <input id="s-start" type="datetime-local" className={inputCls} value={f.start} onChange={set("start")} required disabled={locked} />
      </Field>
      <Field label={T("Duration (minutes)")} id="s-dur">
        <input id="s-dur" type="number" min={15} max={240} className={inputCls} value={f.duration} onChange={set("duration")} disabled={locked} />
      </Field>
      <Field label={T("Capacity (spots)")} id="s-cap">
        <input id="s-cap" type="number" min={1} max={50} className={inputCls} value={f.capacity} onChange={set("capacity")} />
      </Field>
      <Field label={T("Price ($)")} id="s-price">
        <input id="s-price" type="number" min={1} step="0.5" className={inputCls} value={f.price} onChange={set("price")} disabled={locked} />
      </Field>
      <Field label={T("Deposit ($)")} id="s-dep">
        <input id="s-dep" type="number" min={0} step="0.5" className={inputCls} value={f.deposit} onChange={set("deposit")} disabled={locked} />
      </Field>
      <Field label={T("Description (optional)")} id="s-desc" wide>
        <textarea id="s-desc" rows={2} maxLength={500} className={inputCls} value={f.description} onChange={set("description")} />
      </Field>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" disabled={busy}>{busy ? T("Saving…") : editing ? T("Save changes") : T("Create session")}</Button>
        <Button type="button" variant="ghost" onClick={onDone}>{T("Cancel")}</Button>
      </div>
    </form>
  );
}
