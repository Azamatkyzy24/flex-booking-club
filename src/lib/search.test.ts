import { describe, expect, it } from "vitest";
import type { Session } from "./gym";
import { normalize, searchSessions } from "./search";

const base = { start: "2030-01-01T10:00:00Z", duration: 60, price: 10, depositPct: 50, capacity: 10, booked: 0 };
const list: Session[] = [
  { ...base, id: "1", name: "Morning Yoga Flow", type: "Group Class", trainer: "Anna Petrova", description: "Gentle stretching" },
  { ...base, id: "2", name: "Strength Basics", type: "Personal Training", trainer: "Liam Chen", description: null },
  { ...base, id: "3", name: "Evening HIIT", type: "Group Class", trainer: "Anna Petrova", description: "Cardio intervals" },
];

describe("normalize", () => {
  it("lower-cases, trims and removes accents", () => {
    expect(normalize("  Café   YOGA ")).toBe("cafe yoga");
  });
});

describe("searchSessions", () => {
  it("returns everything for an empty or blank search", () => {
    expect(searchSessions(list, "")).toHaveLength(3);
    expect(searchSessions(list, "   ")).toHaveLength(3);
  });
  it("finds by class name, ignoring case", () => {
    expect(searchSessions(list, "yoga").map((s) => s.id)).toEqual(["1"]);
  });
  it("finds by trainer name", () => {
    expect(searchSessions(list, "anna").map((s) => s.id)).toEqual(["1", "3"]);
  });
  it("finds by type", () => {
    expect(searchSessions(list, "personal").map((s) => s.id)).toEqual(["2"]);
  });
  it("finds by description", () => {
    expect(searchSessions(list, "cardio").map((s) => s.id)).toEqual(["3"]);
  });
  it("needs every word to match", () => {
    expect(searchSessions(list, "anna yoga").map((s) => s.id)).toEqual(["1"]);
    expect(searchSessions(list, "anna strength")).toEqual([]);
  });
  it("returns an empty list when nothing matches", () => {
    expect(searchSessions(list, "swimming")).toEqual([]);
  });
});
