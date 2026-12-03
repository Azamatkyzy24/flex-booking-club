import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { register } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/gym/LanguageSwitcher";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [
    { title: "Create account — GymFlow" },
    { name: "description", content: "Create your GymFlow member account." },
    { property: "og:title", content: "Create account — GymFlow" },
    { property: "og:description", content: "Join GymFlow to book classes and personal training." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Register,
});

const inputCls =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none";

function Register() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { t, msg } = useT();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) { setError(t("register.errName")); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError(t("register.errEmail")); return; }
    if (password.length < 6) { setError(t("register.errPassword")); return; }
    if (password !== confirm) { setError(t("err.pwMatch")); return; }
    setBusy(true);
    try {
      await register(fullName.trim(), email.trim(), password);
      navigate({ to: "/", replace: true });
    } catch (err) {
      setError(err instanceof Error && err.message ? msg(err.message) : t("register.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="flex items-center justify-between">
        <p className="font-display text-2xl font-bold">Gym<span className="text-primary">Flow</span></p>
        <LanguageSwitcher />
      </div>
      <h1 className="mt-6 text-3xl font-bold">{t("register.title")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t("register.subtitle")}</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="fullName" className="mb-1 block text-sm font-semibold">{t("register.fullName")}</label>
          <input id="fullName" type="text" autoComplete="name" value={fullName}
            onChange={(e) => setFullName(e.target.value)} className={inputCls} placeholder="Alex Morgan" />
        </div>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-semibold">{t("common.email")}</label>
          <input id="email" type="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-semibold">{t("common.password")}</label>
          <input id="password" type="password" autoComplete="new-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={inputCls} placeholder={t("register.passwordHint")} />
        </div>
        <div>
          <label htmlFor="confirm" className="mb-1 block text-sm font-semibold">{t("register.confirm")}</label>
          <input id="confirm" type="password" autoComplete="new-password" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} className={inputCls} placeholder={t("register.confirmHint")} />
        </div>
        {error && <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={busy} className="h-12 w-full text-base font-bold">
          {busy ? t("register.busy") : t("register.submit")}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t("register.haveAccount")}{" "}
        <Link to="/login" className="font-semibold text-primary hover:underline">{t("register.login")}</Link>
      </p>
    </main>
  );
}
