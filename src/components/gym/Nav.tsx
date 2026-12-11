import { Link } from "@tanstack/react-router";
import { useGym } from "@/lib/store";
import { useTrainerId } from "@/lib/trainer";
import { useIsAdmin } from "@/lib/useIsAdmin";
import { NotificationBanner } from "@/components/gym/NotificationBanner";
import {
  Home,
  Dumbbell,
  User,
  Users,
  Newspaper,
  LayoutDashboard,
  ShieldCheck,
} from "lucide-react";
import { MemberAvatar } from "@/components/gym/MemberAvatar";
import { LanguageSwitcher } from "@/components/gym/LanguageSwitcher";
import { useT, type Key } from "@/lib/i18n";
import { tn } from "@/lib/i18n";

const baseItems = [
  { to: "/", label: "nav.home", icon: Home },
  { to: "/workouts", label: "nav.workouts", icon: Dumbbell },
  { to: "/trainers", label: "nav.trainers", icon: Users },
  { to: "/news", label: "nav.news", icon: Newspaper },
  { to: "/profile", label: "nav.profile", icon: User },
] satisfies { to: string; label: Key; icon: typeof Home }[];

const trainerItem = {
  to: "/trainer",
  label: "nav.trainer",
  icon: LayoutDashboard,
} as const;

const adminItem = {
  to: "/admin",
  label: "nav.admin",
  icon: ShieldCheck,
} as const;

export function Nav() {
  const g = useGym();
  const { trainerId } = useTrainerId();
  const { isAdmin } = useIsAdmin();
  const { t } = useT();

  const items = [
    ...baseItems,
    ...(trainerId ? [trainerItem] : []),
    ...(isAdmin ? [adminItem] : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="font-display text-xl font-bold">
            Gym<span className="text-primary">Flow</span>
          </Link>

          <nav className="hidden gap-1 lg:flex">
            {/* Profile is not in the top menu: the photo on the right opens it */}
            {items.filter((i) => i.to !== "/profile").map((i) => (
              <Link
                key={i.to}
                to={i.to}
                activeOptions={{ exact: i.to === "/" }}
                className="rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
                activeProps={{ className: "bg-secondary !text-primary" }}
              >
                {t(i.label)}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
          <LanguageSwitcher />
          {g && (
            <Link
              to="/profile"
              aria-label={t("nav.profile")}
              title={t("nav.profile")}
              className="flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-semibold transition-colors hover:border-primary"
              activeProps={{ className: "border-primary bg-secondary text-primary" }}
            >
              <MemberAvatar name={tn(g.name)} url={g.avatarUrl} className="h-6 w-6 text-[10px]" />

              <span className="hidden max-w-36 truncate xl:inline">
                {tn(g.name)}
              </span>
            </Link>
          )}
          </div>
        </div>
      </header>

      <NotificationBanner />

      <nav
        style={{
          gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
        }}
        className="fixed inset-x-0 bottom-0 z-20 grid border-t border-border bg-card lg:hidden"
      >
        {items.map((i) => (
          <Link
            key={i.to}
            to={i.to}
            activeOptions={{ exact: i.to === "/" }}
            className="flex min-h-11 min-w-0 flex-col items-center gap-1 py-2 text-[10px] font-semibold text-muted-foreground"
            activeProps={{ className: "!text-primary" }}
          >
            <i.icon className="h-5 w-5" />
            <span className="max-w-full truncate">
              {t(i.label)}
            </span>
          </Link>
        ))}
      </nav>
    </>
  );
}