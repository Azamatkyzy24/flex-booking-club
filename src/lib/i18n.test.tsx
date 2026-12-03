import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import {
  DICTS, LANGS, detectLang, formatDate, setLang, translate, translateMessage, translatePlural, type Key,
} from "./i18n";
import { validateAvatarFile, validateMemberName, validatePassword } from "./profile";
import { LanguageSwitcher } from "@/components/gym/LanguageSwitcher";
import { StatusBadge } from "@/components/gym/format";

const keys = (lang: "en" | "ru" | "kk") => Object.keys(DICTS[lang]).sort();
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

beforeEach(() => { act(() => setLang("en")); });

describe("Languages", () => {
  it("L01: Kazakh, Russian and English have exactly the same texts, none empty", () => {
    expect(keys("ru")).toEqual(keys("en"));
    expect(keys("kk")).toEqual(keys("en"));
    for (const l of LANGS) for (const v of Object.values(DICTS[l.code])) expect(v.trim()).not.toBe("");
  });

  it("L02: every translation keeps the same {placeholders} as English", () => {
    for (const k of Object.keys(DICTS.en) as Key[]) {
      const want = [...new Set(vars(DICTS.en[k]))];
      expect([...new Set(vars(DICTS.ru[k]))], `ru ${k}`).toEqual(want);
      expect([...new Set(vars(DICTS.kk[k]))], `kk ${k}`).toEqual(want);
    }
  });

  it("L03: placeholders are filled in", () => {
    expect(translate("ru", "home.hello", { name: "Айдана" })).toBe("Привет, Айдана! Готовы к тренировке?");
    expect(translate("kk", "wallet.topUp", { amount: "$20.00" })).toBe("$20.00 толтыру");
  });

  it("L04: Russian plural forms: 1 место, 2 места, 5 мест, 11 мест, 21 место", () => {
    expect(translatePlural("ru", "card.spotsLeft", 1)).toBe("Осталось 1 место");
    expect(translatePlural("ru", "card.spotsLeft", 2)).toBe("Осталось 2 места");
    expect(translatePlural("ru", "card.spotsLeft", 5)).toBe("Осталось 5 мест");
    expect(translatePlural("ru", "card.spotsLeft", 11)).toBe("Осталось 11 мест");
    expect(translatePlural("ru", "card.spotsLeft", 21)).toBe("Осталось 21 место");
  });

  it("L05: English and Kazakh plurals", () => {
    expect(translatePlural("en", "card.spotsLeft", 1)).toBe("1 spot left");
    expect(translatePlural("en", "card.spotsLeft", 0)).toBe("0 spots left");
    expect(translatePlural("kk", "card.spotsLeft", 3)).toBe("3 орын қалды");
  });

  it("L06: first visit uses the browser language; a saved choice wins", () => {
    expect(detectLang(null, "kk-KZ")).toBe("kk");
    expect(detectLang(null, "ru-RU")).toBe("ru");
    expect(detectLang(null, "de-DE")).toBe("en");
    expect(detectLang("en", "ru-RU")).toBe("en");
    expect(detectLang("fr", "kk")).toBe("kk"); // broken saved value is ignored
  });

  it("L07: choosing a language saves it and sets <html lang>", () => {
    // Our own small storage, so the test works with every Node.js version
    // (new Node versions have their own localStorage that is not the browser one).
    const saved: Record<string, string> = {};
    const fake = { getItem: (k: string) => saved[k] ?? null, setItem: (k: string, v: string) => { saved[k] = v; } };
    const real = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", { value: fake, configurable: true });
    try {
      act(() => setLang("kk"));
      expect(saved["gymflow.lang"]).toBe("kk");
      expect(document.documentElement.lang).toBe("kk");
    } finally {
      if (real) Object.defineProperty(window, "localStorage", real);
    }
  });

  it("L08: dates are written in the chosen language", () => {
    const iso = "2026-12-03T14:00:00Z";
    expect(formatDate("en", iso, { month: "long", timeZone: "UTC" })).toBe("December");
    expect(formatDate("ru", iso, { day: "numeric", month: "long", timeZone: "UTC" })).toBe("3 декабря");
  });

  it("L09: error messages from the profile checks are translated; unknown ones stay as they are", () => {
    expect(translateMessage("ru", validateMemberName("A")!)).toBe("Имя должно быть от 2 до 60 символов.");
    expect(translateMessage("kk", validatePassword("abc", "abc")!)).toBe("Құпиясөз кемінде 8 таңбадан тұруы керек.");
    expect(translateMessage("ru", validateAvatarFile({ type: "image/gif", size: 1 })!)).toBe("Выберите картинку JPG, PNG или WEBP.");
    expect(translateMessage("kk", "Some new database error")).toBe("Some new database error");
  });

  it("L10: the switcher changes the language on the page", () => {
    render(<><LanguageSwitcher /><StatusBadge status="upcoming" /></>);
    expect(screen.getByText("Upcoming")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "РУС" }));
    expect(screen.getByText("Предстоит")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "РУС" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "ҚАЗ" }));
    expect(screen.getByText("Алдағы")).toBeInTheDocument();
  });
});
