import clsx from "clsx";
import { BarChart3, FlaskConical, Globe, Lightbulb, LogOut, Menu, NotebookText, Settings, ShieldCheck, Users, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { DemoBanner } from "./demo";
import { track } from "../lib/track";
import { buttonClass } from "./ui";

export function Logo({ to = "/", className, size = "md" }: { to?: string; className?: string; size?: "sm" | "md" }) {
  return (
    <Link
      to={to}
      aria-label="First Five home"
      className={clsx(
        "inline-flex items-baseline rounded-md font-extrabold tracking-[-0.06em] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        size === "md" ? "text-[25px]" : "text-[20px]",
        className,
      )}
    >
      firstfive<span className="text-growth">.</span>
    </Link>
  );
}

// ───────────────────────────── Marketing ─────────────────────────────

const MARKETING_LINKS = [
  { hash: "how", label: "How it works" },
  { hash: "product", label: "Product" },
];

function SectionLink({ hash, children, className, onClick }: { hash: string; children: ReactNode; className?: string; onClick?: () => void }) {
  const location = useLocation();
  if (location.pathname === "/") {
    return (
      <a href={`#${hash}`} className={className} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link to={`/#${hash}`} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}

export function MarketingHeader() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname, location.hash]);
  const navLink = "rounded-md px-1 py-2 text-[14px] font-semibold text-ink-soft transition-colors hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
  return (
    <header className="sticky top-0 z-30 border-b border-sage/60 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
          {MARKETING_LINKS.map((l) => (
            <SectionLink key={l.hash} hash={l.hash} className={navLink}>
              {l.label}
            </SectionLink>
          ))}
          <Link to="/judges" className={navLink}>
            For judges
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/app" onClick={() => track("paid_cta_clicked", "header")} className={buttonClass("primary", "md", "h-11 px-4 text-[14px]")}>
            Try First Five
          </Link>
          <button
            className="rounded-md p-2 text-ink-soft hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="marketing-menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="marketing-menu" aria-label="Main" className="border-t border-sage/60 bg-ivory px-4 pb-4 pt-2 md:hidden">
          {MARKETING_LINKS.map((l) => (
            <SectionLink key={l.hash} hash={l.hash} className="block rounded-md px-2 py-3 text-[15px] font-semibold text-ink hover:bg-sage-soft">
              {l.label}
            </SectionLink>
          ))}
          <Link to="/judges" className="block rounded-md px-2 py-3 text-[15px] font-semibold text-ink hover:bg-sage-soft">
            For judges
          </Link>
          <Link to="/app" className="block rounded-md px-2 py-3 text-[15px] font-semibold text-ink hover:bg-sage-soft">
            Try First Five
          </Link>
        </nav>
      )}
    </header>
  );
}

export function MarketingFooter() {
  const link = "text-[14px] text-ink-soft hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded";
  return (
    <footer className="border-t border-sage/60 bg-ivory">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-8 px-4 py-10 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Logo size="sm" />
          <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">Conversion optimisation for online stores. Don't just track conversions. Optimise them.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 gap-y-2.5 sm:grid-cols-3">
          <SectionLink hash="how" className={link}>
            How it works
          </SectionLink>
          <Link to="/judges" className={link}>
            For judges
          </Link>
          <Link to="/tour" className={link}>
            Guided tour
          </Link>
          <Link to="/privacy" className={link}>
            Privacy
          </Link>
          <Link to="/terms" className={link}>
            Terms
          </Link>
          <Link to="/login" className={link}>
            Builder sign in
          </Link>
        </nav>
      </div>
      <div className="border-t border-sage/60 py-4 text-center text-[12px] text-ink-muted">© {new Date().getFullYear()} First Five. Skin & Co. is a fictional store used for demonstration.</div>
    </footer>
  );
}

export function MarketingLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <MarketingHeader />
      <main className="flex-1">{children ?? <Outlet />}</main>
      <MarketingFooter />
    </div>
  );
}

// ───────────────────────────── App shell ─────────────────────────────

const NAV = [
  { to: "/app/websites", label: "Stores & apps", icon: Globe },
  { to: "/app/acquisition", label: "Acquisition", icon: BarChart3 },
  { to: "/app/tests", label: "Studies", icon: Users },
  { to: "/app/reports", label: "Reports", icon: NotebookText },
  { to: "/app/opportunities", label: "Opportunities", icon: Lightbulb },
  { to: "/app/experiments", label: "Experiments", icon: FlaskConical },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export function AppLayout() {
  const { me, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [location.pathname]);

  const isGuest = Boolean(me?.user.isGuest);
  const links = [...NAV.filter((l) => !(isGuest && l.to === "/app/settings")), ...(me?.user.role === "superadmin" ? [{ to: "/app/admin", label: "Superadmin", icon: ShieldCheck }] : [])];
  const navItems = links.map((l) => (
    <NavLink
      key={l.to}
      to={l.to}
      className={({ isActive: routeActive }) => {
        // Acquisition, Opportunities and Experiments live under a store's tabs; light the matching nav item instead of "Stores & apps".
        const tab = /^\/app\/websites\/[^/]+\/(acquisition|opportunities|experiments)/.exec(location.pathname)?.[1];
        const isActive = tab ? l.to === `/app/${tab}` : routeActive;
        return clsx(
          "flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          isActive ? "bg-accent-soft text-accent-ink" : "text-ink-soft hover:bg-slate-100 hover:text-ink",
        )
      }}
    >
      <l.icon className="h-4 w-4" aria-hidden />
      {l.label}
    </NavLink>
  ));

  const signOut = async () => {
    // End the session, then load the next page fresh. Clearing the session in place would make the
    // app page we're on open a demo store before the redirect, and a full load also drops cached data.
    await logout({ keepState: true });
    window.location.replace(isGuest ? "/" : "/login");
  };

  return (
    <div className="min-h-screen bg-canvas">
      {isGuest && <DemoBanner />}
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-content items-center gap-6 px-4 sm:px-6">
          <Logo to="/app" />
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="App">
            {navItems}
          </nav>
          <div className="ml-auto hidden items-center gap-3 lg:flex">
            {!isGuest && (
              <span className="max-w-[14rem] truncate text-sm text-ink-muted" title={me?.user.email}>
                {me?.user.name || me?.user.email}
              </span>
            )}
            <button onClick={signOut} className={buttonClass("ghost", "sm")}>
              <LogOut className="h-4 w-4" aria-hidden /> {isGuest ? "Exit demo" : "Log out"}
            </button>
          </div>
          <button
            className="ml-auto rounded-md p-2 text-ink-soft hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <nav id="mobile-nav" className="space-y-1 border-t border-line px-4 py-3 lg:hidden" aria-label="App">
            {navItems}
            <button onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-ink-soft hover:bg-slate-100">
              <LogOut className="h-4 w-4" aria-hidden /> {isGuest ? "Exit demo" : "Log out"}
            </button>
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-content px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  );
}

// ───────────────────────────── Participant ─────────────────────────────

export function ParticipantLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-2xl items-center px-4">
          <span className="inline-flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-xs font-bold text-white" aria-hidden>
              F
            </span>
            <span className="text-sm font-semibold text-ink">First Five</span>
            <span className="text-sm text-ink-muted">· Usability test</span>
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:py-12">{children}</main>
    </div>
  );
}

