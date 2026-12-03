import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ ask: vi.fn(), state: null as unknown, trainers: [] as unknown[] }));

vi.mock("@/integrations/supabase/client", () => {
  const chain: Record<string, unknown> = {};
  chain["select"] = () => chain; chain["order"] = () => chain;
  chain["then"] = (res: (v: unknown) => unknown) => res({ data: h.trainers, error: null });
  return { supabase: { from: () => chain, auth: { getSession: async () => ({ data: { session: null } }) } } };
});
vi.mock("@/lib/store", () => ({ useGym: () => h.state, refreshGym: vi.fn() }));
vi.mock("@/lib/assistant.functions", () => ({ askAssistant: (...a: unknown[]) => h.ask(...a) }));
vi.mock("@tanstack/react-router", async (orig) => {
  const real = await orig<typeof import("@tanstack/react-router")>();
  return { ...real, Link: ({ children, to, params, ...rest }: { children: React.ReactNode; to: string; params?: Record<string, string> } & Record<string, unknown>) =>
    <a href={to.replace(/\$(\w+)/g, (_, k: string) => params?.[k] ?? "")} className={String(rest["className"] ?? "")}>{children}</a> };
});

import { AssistantWidget } from "@/components/gym/AssistantWidget";

const future = (d: number, hour: number) => { const x = new Date(Date.now() + d * 864e5); x.setHours(hour, 0, 0, 0); return x.toISOString(); };
const sess = (id: string, name: string, trainerId: number, trainer: string, price: number, d: number, hour: number) =>
  ({ id, name, type: "Group Class", trainer, trainerId, trainerSlug: null, start: future(d, hour), duration: 50, price, depositPct: 50, capacity: 10, booked: 2 });

const wrap = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AssistantWidget /></QueryClientProvider>);

beforeEach(() => {
  h.ask.mockReset().mockRejectedValue(new Error("no server")); // default: the AI is unavailable → built-in matching
  h.trainers = [
    { trainer_id: 5, full_name: "Marcus Reed", slug: "marcus-reed", specialty: "Boxing & Conditioning", professional_title: "Boxing & Conditioning Coach", photo_url: null, expertise: ["Boxing"] },
    { trainer_id: 4, full_name: "Ava Patel", slug: "ava-patel", specialty: "Indoor Cycling", professional_title: "Indoor Cycling Instructor", photo_url: null, expertise: ["Cycling"] },
  ];
  h.state = {
    name: "Mia", email: "m@x.com", balance: 50, bookings: [], txs: [],
    sessions: [sess("11", "Boxing Fundamentals", 5, "Marcus Reed", 12, 2, 18), sess("12", "Morning Spin", 4, "Ava Patel", 10, 1, 7)],
  };
});
afterEach(cleanup);

describe("assistant widget", () => {
  it("starts as a small, clearly labelled button and opens a chat panel on click", () => {
    wrap();
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /open the gymflow ai assistant/i }));
    const panel = screen.getByRole("dialog", { name: /gymflow assistant/i });
    expect(within(panel).getByText(/what kind of workout are you in the mood for/i)).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Boxing" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /open the gymflow ai assistant/i })).toBeNull(); // the button gives way to the panel
  });

  it("closes with the X button and with Escape", () => {
    wrap();
    fireEvent.click(screen.getByRole("button", { name: /open the gymflow/i }));
    fireEvent.click(screen.getByRole("button", { name: /close assistant/i }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /open the gymflow/i }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks a question, then shows matching classes with a Book link and the trainer", async () => {
    wrap();
    fireEvent.click(screen.getByRole("button", { name: /open the gymflow/i }));
    fireEvent.click(screen.getByRole("button", { name: "Boxing" }));
    expect(await screen.findByText(/what price range suits you/i)).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "$10–20" }));
    expect(await screen.findByText("Boxing Fundamentals", { selector: "p" })).toBeInTheDocument();
    expect(screen.queryByText("Morning Spin")).toBeNull(); // not a boxing class
    expect(screen.getByRole("link", { name: "Book" })).toHaveAttribute("href", "/book/11");
    expect(screen.getByRole("link", { name: /marcus reed/i })).toHaveAttribute("href", "/trainers/marcus-reed");
    expect(screen.getByText("$12.00")).toBeInTheDocument();
  });

  it("understands a typed message", async () => {
    wrap();
    fireEvent.click(screen.getByRole("button", { name: /open the gymflow/i }));
    const box = screen.getByLabelText("Your message");
    expect(screen.getByRole("button", { name: /send message/i })).toBeDisabled();
    fireEvent.change(box, { target: { value: "I love cycling, up to $15" } });
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));
    expect(await screen.findByText("Morning Spin", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("I love cycling, up to $15")).toBeInTheDocument();
    expect(box).toHaveValue("");
  });

  it("uses the AI answer when the server returns one, and ignores class ids it does not know", async () => {
    h.ask.mockResolvedValue({ text: "Marcus's boxing class is a great fit!", quickReplies: ["Cheaper"], classIds: ["11", "does-not-exist"], source: "ai" });
    wrap();
    fireEvent.click(screen.getByRole("button", { name: /open the gymflow/i }));
    fireEvent.change(screen.getByLabelText("Your message"), { target: { value: "something with punching" } });
    fireEvent.submit(screen.getByLabelText("Your message").closest("form")!);
    expect(await screen.findByText(/great fit/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Book" })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Cheaper" })).toBeInTheDocument();
    const [{ data }] = h.ask.mock.calls[0] as [{ data: { messages: { role: string }[]; candidates: { id: string }[] } }];
    expect(data.messages.at(-1)?.role).toBe("user");
    expect(data.candidates.map((c) => c.id).sort()).toEqual(["11", "12"]);
  });

  it("sends only classes the member can still book (not already booked ones)", async () => {
    (h.state as { bookings: unknown[] }).bookings = [{ id: "b", sessionId: "12", cancelled: false }];
    h.ask.mockResolvedValue({ text: "ok", quickReplies: [], classIds: [], source: "ai" });
    wrap();
    fireEvent.click(screen.getByRole("button", { name: /open the gymflow/i }));
    fireEvent.click(screen.getByRole("button", { name: "Cycling" }));
    await waitFor(() => expect(h.ask).toHaveBeenCalled());
    const [{ data }] = h.ask.mock.calls[0] as [{ data: { candidates: { id: string }[] } }];
    expect(data.candidates.map((c) => c.id)).toEqual(["11"]);
  });

  it("'New chat' clears the conversation", async () => {
    wrap();
    fireEvent.click(screen.getByRole("button", { name: /open the gymflow/i }));
    fireEvent.click(screen.getByRole("button", { name: "Boxing" }));
    await screen.findByText(/what price range/i);
    fireEvent.click(screen.getByRole("button", { name: /new chat/i }));
    expect(screen.queryByText(/what price range/i)).toBeNull();
    expect(screen.getByText(/what kind of workout are you in the mood for/i)).toBeInTheDocument();
  });

  it("shows nothing when nobody is signed in", () => {
    h.state = null;
    wrap();
    expect(screen.queryByRole("button", { name: /open the gymflow/i })).toBeNull();
  });
});
