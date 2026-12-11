import type { Session } from "./gym";
import { T, tc, tn } from "./i18n";

/** Lower-case, remove accents and extra spaces, so "Yoga " finds "yoga" and "Café" finds "cafe". */
export const normalize = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Text search over the workouts list. Every word typed must appear somewhere in the class
 * name, trainer, type or description (so "yoga anna" finds Anna's yoga classes).
 * An empty search returns the list unchanged.
 */
export function searchSessions(list: Session[], query: string): Session[] {
  const words = normalize(query).split(" ").filter(Boolean);
  if (words.length === 0) return list;
  return list.filter((s) => {
    // English and the current language, so "йога" and "yoga" both work
    const haystack = normalize([s.name, s.trainer, s.type, s.description ?? "",
      tc(s.name), tn(s.trainer), T(s.type), tc(s.description)].join(" "));
    return words.every((w) => haystack.includes(w));
  });
}
