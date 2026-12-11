import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock, Send, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/components/gym/format";
import {
  GREETING, INTEREST_CHIPS, MAX_CHARS, Q_INTEREST, START_OVER, basicReply, buildCandidates, type AssistantReply, type ChatMsg,
} from "@/lib/assistant";
import { askAssistant } from "@/lib/assistant.functions";
import { trainerPath, trainersQuery, type Trainer } from "@/lib/catalog";
import { depositOf, money, spotsLeft, type Session } from "@/lib/gym";
import { useGym } from "@/lib/store";
import { T, tc, tn } from "@/lib/i18n";

interface Turn extends ChatMsg { classIds: string[]; chips: string[] }
// built when the chat opens, so it is in the language chosen at that moment
const welcome = (): Turn => ({ role: "assistant", text: `${T(GREETING)} ${T(Q_INTEREST)}`, classIds: [], chips: INTEREST_CHIPS });

/** A small round trainer photo (initials if there is no photo or it fails to load). */
function MiniAvatar({ t }: { t: Trainer }) {
  const [broken, setBroken] = useState(false);
  if (t.photo_url && !broken) {
    return <img src={t.photo_url} alt="" loading="lazy" onError={() => setBroken(true)} className="h-8 w-8 shrink-0 rounded-full object-cover object-top" />;
  }
  return <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
    {tn(t.full_name).split(" ").map((n) => n[0]).join("").slice(0, 2)}
  </span>;
}

function ClassMini({ s }: { s: Session }) {
  const left = Math.max(0, spotsLeft(s));
  return <div className="rounded-xl border border-border bg-card p-3 text-sm">
    <div className="flex items-start justify-between gap-2">
      <p className="font-bold leading-snug">{tc(s.name)}</p>
      <Badge variant={s.type === "Group Class" ? "secondary" : "default"} className="shrink-0">{T(s.type)}</Badge>
    </div>
    <p className="mt-1 flex items-center gap-1.5 text-muted-foreground"><Clock className="h-3.5 w-3.5" aria-hidden />{fmtDate(s.start)} · {T("{n} min", { n: s.duration })}</p>
    <div className="mt-2 flex items-end justify-between gap-2">
      <div>
        <span className="text-base font-bold">{money(s.price)}</span>
        <span className="ml-2 text-xs text-muted-foreground">{T("deposit {amount} · {n} left", { amount: money(depositOf(s)), n: left })}</span>
      </div>
      <Button asChild size="sm"><Link to="/book/$id" params={{ id: s.id }}>{T("Book")}</Link></Button>
    </div>
  </div>;
}

function TrainerChip({ t }: { t: Trainer }) {
  return <Link to="/trainers/$slug" params={{ slug: trainerPath(t.trainer_id, t.slug) }}
    className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3 text-xs transition-colors hover:border-primary">
    <MiniAvatar t={t} />
    <span><span className="font-bold">{tn(t.full_name)}</span><span className="block text-muted-foreground">{tc(t.professional_title ?? t.specialty)}</span></span>
  </Link>;
}

/** A small "Ask AI" button in the corner of the page. It opens a chat panel on the right where members describe
 *  the workout they want and their budget; the assistant asks a question or two and suggests classes and trainers. */
export function AssistantWidget() {
  const g = useGym();
  const { data: trainers } = useQuery(trainersQuery);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>(() => [welcome()]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView?.({ block: "end" }); }, [turns, loading, open]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!g) return null;

  const send = async (raw: string) => {
    const text = raw.trim().slice(0, MAX_CHARS);
    if (!text || loading) return;
    if (text === START_OVER) { setTurns([welcome()]); setInput(""); return; }
    const next: Turn[] = [...turns, { role: "user", text, classIds: [], chips: [] }];
    setTurns(next); setInput(""); setLoading(true);
    const history: ChatMsg[] = next.map(({ role, text: t }) => ({ role, text: t }));
    const candidates = buildCandidates(g.sessions, trainers ?? [], {
      now: Date.now(), fmt: fmtDate,
      bookedIds: new Set(g.bookings.filter((b) => !b.cancelled).map((b) => b.sessionId)),
    });
    let reply: AssistantReply;
    try { reply = (await askAssistant({ data: { messages: history, candidates } })) ?? basicReply(history, candidates); }
    catch (err) { console.warn("[assistant] server call failed, using built-in matching:", err); reply = basicReply(history, candidates); } // logged out, offline...: use the built-in matching
    setTurns((t) => [...t, { role: "assistant", text: reply.text, classIds: reply.classIds, chips: reply.quickReplies }]);
    setLoading(false);
  };

  const sessionOf = (id: string) => g.sessions.find((s) => s.id === id);
  const trainerOf = (s: Session) => trainers?.find((t) => t.trainer_id === s.trainerId);
  const lastIndex = turns.length - 1;

  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} aria-label={T("Open the GymFlow AI assistant")} aria-expanded={false}
      className="fixed bottom-24 right-4 z-40 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:bottom-6 md:right-6">
      <span className="relative flex h-5 w-5 items-center justify-center">
        <Sparkles className="h-5 w-5" aria-hidden />
        <span aria-hidden className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-primary-foreground motion-safe:animate-pulse" />
      </span>
      {T("Ask AI")}
    </button>;
  }

  return <aside role="dialog" aria-label={T("GymFlow assistant")}
    className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-background shadow-2xl animate-in slide-in-from-right duration-200 sm:w-[26rem]">
    <header className="flex items-center gap-3 border-b border-border px-4 py-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground"><Sparkles className="h-5 w-5" aria-hidden /></span>
      <div className="flex-1">
        <h2 className="text-base font-bold leading-tight">{T("GymFlow assistant")}</h2>
        <p className="text-xs text-muted-foreground">{T("Finds classes and trainers for you")}</p>
      </div>
      {turns.length > 1 && <Button variant="ghost" size="sm" onClick={() => void send(START_OVER)}>{T("New chat")}</Button>}
      <Button variant="ghost" size="icon" aria-label={T("Close assistant")} onClick={() => setOpen(false)}><X className="h-5 w-5" aria-hidden /></Button>
    </header>

    <div role="log" aria-live="polite" aria-label={T("Conversation")} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
      {turns.map((m, i) => {
        const sessions = m.classIds.flatMap((id) => { const s = sessionOf(id); return s ? [s] : []; });
        const tr = [...new Map(sessions.flatMap((s) => { const t = trainerOf(s); return t ? [[t.trainer_id, t] as const] : []; })).values()];
        return <div key={i} className={m.role === "user" ? "flex justify-end" : "space-y-2"}>
          <p className={m.role === "user"
            ? "max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground"
            : "max-w-[92%] rounded-2xl rounded-tl-sm border border-border bg-card px-3.5 py-2 text-sm"}>{m.role === "user" ? T(m.text) : m.text}</p>
          {sessions.length > 0 && <div className="space-y-2">{sessions.map((s) => <ClassMini key={s.id} s={s} />)}</div>}
          {tr.length > 0 && <div>
            <p className="mb-1 text-xs font-semibold text-muted-foreground">{T("Trainers")}</p>
            <div className="flex flex-wrap gap-2">{tr.map((t) => <TrainerChip key={t.trainer_id} t={t} />)}</div>
          </div>}
          {i === lastIndex && !loading && m.chips.length > 0 && <div className="flex flex-wrap gap-2 pt-1">
            {m.chips.map((c) => <button key={c} type="button" onClick={() => void send(c)}
              className="rounded-full border border-primary/50 px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10">{T(c)}</button>)}
          </div>}
        </div>;
      })}
      {loading && <p className="w-fit rounded-2xl rounded-tl-sm border border-border bg-card px-3.5 py-2 text-sm text-muted-foreground" role="status">{T("Thinking…")}</p>}
      <div ref={endRef} />
    </div>

    <form className="border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
      <div className="flex gap-2">
        <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} maxLength={MAX_CHARS} disabled={loading}
          aria-label={T("Your message")} placeholder={T("e.g. I like boxing, around $10–20")}
          className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none" />
        <Button type="submit" size="icon" disabled={loading || !input.trim()} aria-label={T("Send message")}><Send className="h-4 w-4" aria-hidden /></Button>
      </div>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">{T("Suggestions can be wrong. Check the class details before you book.")}</p>
    </form>
  </aside>;
}