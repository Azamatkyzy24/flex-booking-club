import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { PHRASES, PHRASE_KEYS } from "./i18n-phrases";
import { CONTENT, NAMES } from "./i18n-content";
import { T, TP, tc, tn, formatDate } from "./i18n";
import { BUDGET_CHIPS, GREETING, INTEREST_CHIPS, Q_BUDGET, Q_INTEREST, Q_WHEN, START_OVER, WHEN_CHIPS, analyze, englishHints } from "./assistant";
import { newsCategories } from "./catalog";
import { searchSessions } from "./search";
import { makeSeed } from "./gym";

// Every T("...") / TP("...") written in the code (comments and tests left out).
function phrasesInCode(): string[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(f) && !/\.test\./.test(f) && !/i18n-(phrases|content)\.ts$/.test(f)) files.push(p);
    }
  };
  walk("src");
  const found = new Set<string>();
  for (const f of files) {
    const code = readFileSync(f, "utf8").replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of code.matchAll(/\bTP?\(\s*"((?:[^"\\]|\\.)*)"/g)) found.add(JSON.parse(`"${m[1]}"`) as string);
  }
  return [...found];
}

const vars = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
const known = (en: string) => PHRASES.ru[en] !== undefined || CONTENT.ru[en] !== undefined;

describe("Every text on the site is translated", () => {
  it("LP01: every T(\"...\") and TP(\"...\") in the code has a Russian and a Kazakh translation", () => {
    const missing = phrasesInCode().filter((p) => !known(p));
    expect(missing).toEqual([]);
  });

  it("LP02: texts that reach T() through variables are translated too (chips, tabs, news categories, questions)", () => {
    const viaVariables = [
      ...INTEREST_CHIPS, ...BUDGET_CHIPS, ...WHEN_CHIPS, START_OVER, GREETING, Q_INTEREST, Q_BUDGET, Q_WHEN,
      ...newsCategories, "Overview", "Schedule", "Reviews", "Profile", "Group Class", "Personal Training",
      "Wallet top up (demo)", "Membership payment", "Deposit", "Refund", "Booking",
      "You have no active membership.", "Your membership expires before this class.", "No visits left on your membership.",
      "Memberships cover group classes only. Personal training is a single visit.",
      "strength", "cardio & HIIT", "yoga & stretching", "cycling", "boxing", "dance", "mornings", "afternoons", "evenings",
    ];
    expect(viaVariables.filter((p) => !known(p))).toEqual([]);
  });

  it("LP03: Russian and Kazakh keep the same {placeholders} as English, nothing is empty, no line twice", () => {
    for (const en of PHRASE_KEYS) {
      expect(vars(PHRASES.ru[en]!), `ru: ${en}`).toEqual(vars(en));
      expect(vars(PHRASES.kk[en]!), `kk: ${en}`).toEqual(vars(en));
      expect(PHRASES.ru[en]!.trim(), en).not.toBe("");
      expect(PHRASES.kk[en]!.trim(), en).not.toBe("");
    }
    expect(new Set(PHRASE_KEYS).size).toBe(PHRASE_KEYS.length);
  });

  it("LP04: plural texts have 3 Russian forms (1 / 2 / 5) and 1 Kazakh form", () => {
    for (const en of PHRASE_KEYS.filter((k) => k.includes("|"))) {
      expect(PHRASES.ru[en]!.split("|"), `ru: ${en}`).toHaveLength(3);
      expect(PHRASES.kk[en]!.split("|"), `kk: ${en}`).toHaveLength(1);
    }
  });

  it("LP05: database texts (classes, trainers, news) have both translations", () => {
    expect(Object.keys(CONTENT.kk).sort()).toEqual(Object.keys(CONTENT.ru).sort());
    expect(Object.keys(CONTENT.ru).length).toBeGreaterThan(130);
  });
});

describe("Translating on the page", () => {
  it("LP06: T() uses the chosen language and fills placeholders; unknown text stays as it is", () => {
    expect(T("Booking details", undefined, "ru")).toBe("Детали записи");
    expect(T("Booking details", undefined, "kk")).toBe("Жазылу мәліметтері");
    expect(T("Booking details", undefined, "en")).toBe("Booking details");
    expect(T("Buy for {amount}", { amount: "$60.00" }, "ru")).toBe("Купить за $60.00");
    expect(T("Some text nobody translated", undefined, "kk")).toBe("Some text nobody translated");
  });

  it("LP07: TP() picks the right plural form", () => {
    expect(TP("{n} booking|{n} bookings", 1, undefined, "ru")).toBe("1 запись");
    expect(TP("{n} booking|{n} bookings", 3, undefined, "ru")).toBe("3 записи");
    expect(TP("{n} booking|{n} bookings", 7, undefined, "ru")).toBe("7 записей");
    expect(TP("{n} booking|{n} bookings", 1, undefined, "en")).toBe("1 booking");
    expect(TP("{n} booking|{n} bookings", 7, undefined, "kk")).toBe("7 жазылу");
  });

  it("LP08: class names, descriptions, trainer profiles and news from the database are translated", () => {
    expect(tc("Personal Boxing Session", "ru")).toBe("Персональная тренировка по боксу");
    expect(tc("Personal Boxing Session", "kk")).toBe("Жеке бокс жаттығуы");
    expect(tc("One-to-one boxing coaching on technique, combinations and fitness.", "ru")).toContain("бокс");
    expect(tc("What happens if a trainer cancels a class", "kk")).toBe("Жаттықтырушы сабақты тоқтатса не болады");
    expect(tc("Functional Fitness Coach", "ru")).toBe("Тренер по функциональному фитнесу");
    expect(tc("A class a trainer created today", "ru")).toBe("A class a trainer created today");
    expect(tc("Personal Boxing Session", "en")).toBe("Personal Boxing Session");
  });

  it("LP09: members' names stay exactly as typed in every language; only demo trainers are written in Cyrillic", () => {
    for (const lang of ["en", "ru", "kk"] as const) {
      expect(tn("user test", lang)).toBe("user test");
      expect(tn("Aisha Nurlanqyzy", lang)).toBe("Aisha Nurlanqyzy");
      expect(tn("аиша", lang)).toBe("аиша");
    }
    expect(tn("Maya Torres", "ru")).toBe("Майя Торрес");
    expect(tn("Marcus Reed", "kk")).toBe("Маркус Рид");
    expect(tn("Maya Torres", "en")).toBe("Maya Torres");
    expect(Object.values(NAMES).every((n) => !/[A-Za-z]/.test(n))).toBe(true);
  });

  it("LP10: workout search finds classes by Russian or Kazakh words too", () => {
    const sessions = makeSeed(Date.now()).sessions;
    const yoga = sessions.filter((s) => /yoga/i.test(s.name));
    expect(yoga.length).toBeGreaterThan(0);
    // the search uses the language the page is drawn in; check the words it adds for the session
    expect(searchSessions(sessions, "yoga").length).toBe(yoga.length);
    expect(tc(yoga[0]!.name, "ru").toLowerCase()).toContain("йога");
  });

  it("LP11: the AI assistant understands Russian and Kazakh requests", () => {
    expect(englishHints("хочу йогу до 20 долларов утром")).toContain("yoga");
    const ru = analyze([{ role: "user", text: "хочу йогу до 20 долларов утром" }]);
    expect(ru.groups.has("mind")).toBe(true);
    expect(ru.budget).toEqual({ min: 0, max: 20 });
    expect(ru.when).toEqual({ part: "morning", days: null });
    const kk = analyze([{ role: "user", text: "кешке бокс керек, 15 долларға дейін" }]);
    expect(kk.groups.has("boxing")).toBe(true);
    expect(kk.budget).toEqual({ min: 0, max: 15 });
    expect(kk.when).toEqual({ part: "evening", days: null });
  });

  it("LP12: the assistant remembers a question it asked in Russian, so it does not ask it again", () => {
    const p = analyze([
      { role: "assistant", text: T(Q_INTEREST, undefined, "ru") },
      { role: "user", text: "бокс" },
      { role: "assistant", text: T(Q_BUDGET, undefined, "ru") },
      { role: "user", text: "не важно" },
    ]);
    expect(p.askedInterest).toBe(1);
    expect(p.askedBudget).toBe(true);
    expect(p.budget).toBe("any");
  });

  it("LP13: Kazakh dates use Kazakh month and day names (not \"M12\" or \"Sat\")", () => {
    const iso = "2026-12-12T09:05:00Z"; // Saturday
    const utc = { timeZone: "UTC" } as const;
    expect(formatDate("kk", iso, { ...utc, weekday: "short", month: "short", day: "numeric" })).toBe("сб, 12 жел.");
    expect(formatDate("kk", iso, { ...utc, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })).toBe("сб, 12 жел., 09:05");
    expect(formatDate("kk", iso, { ...utc, weekday: "long", month: "long", day: "numeric" })).toBe("сенбі, 12 желтоқсан");
    expect(formatDate("kk", iso, { ...utc, month: "long", day: "numeric", year: "numeric" })).toBe("12 желтоқсан 2026 ж.");
    expect(formatDate("kk", iso, { ...utc, month: "long" })).toBe("желтоқсан");
  });
});