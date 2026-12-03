import { LANGS, useT } from "@/lib/i18n";

/** ҚАЗ · РУС · ENG buttons. The choice is saved in the browser. */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useT();
  return (
    <div role="group" aria-label={t("nav.language")} className={`flex rounded-full border border-border p-0.5 text-[11px] font-bold ${className}`}>
      {LANGS.map((l) => (
        <button key={l.code} type="button" lang={l.code} title={l.name} aria-pressed={lang === l.code}
          onClick={() => setLang(l.code)}
          className={`rounded-full px-2 py-1 ${lang === l.code ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
          {l.label}
        </button>
      ))}
    </div>
  );
}
