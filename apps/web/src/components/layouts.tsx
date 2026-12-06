import clsx from "clsx";
import { BarChart3, FlaskConical, LayoutDashboard, Lightbulb, LogOut, Menu, MessageSquareText, Settings, ShieldCheck, Store, Users, X } from "lucide-react";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { DemoBanner } from "./demo";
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
    // Close any open menu first, then scroll, so the sticky header is its normal height when the
    // section lands (a collapsing menu would otherwise pull the heading up under the header).
    const go = (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const target = document.getElementById(hash);
      if (!target) return;
      e.preventDefault();
      onClick?.();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
          window.history.pushState(window.history.state, "", `#${hash}`);
        }),
      );
    };
    return (
      <a href={`#${hash}`} className={className} onClick={go}>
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

const DECK_URL = "https://drive.google.com/file/d/1PrPIBTeHqwNQbLhTFndqNRP9vZRalO7Y/view?usp=sharing";
const VIDEO_URL = "https://youtu.be/oRaEJBMUy5I";

export function MarketingHeader() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname, location.hash]);
  const navLink = "rounded-md px-1 py-2 text-[14px] font-medium text-ink-soft transition-colors hover:text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
  const menuLink = "block rounded-md px-2 py-3 text-[15px] font-semibold text-ink hover:bg-sage-soft";
  return (
    <header className="sticky top-0 z-30 border-b border-sage/60 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1244px] items-center justify-between gap-4 px-4 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {MARKETING_LINKS.map((l) => (
            <SectionLink key={l.hash} hash={l.hash} className={navLink}>
              {l.label}
            </SectionLink>
          ))}
          <Link to="/judge" className={navLink}>
            For judges
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/app" className={buttonClass("primary", "md", "hidden h-10 bg-obsidian px-4 text-[14px] hover:bg-forest sm:inline-flex")}>
            Explore First Five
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
            <SectionLink key={l.hash} hash={l.hash} className={menuLink} onClick={() => setOpen(false)}>
              {l.label}
            </SectionLink>
          ))}
          <Link to="/judge" className={menuLink}>
            For judges
          </Link>
          <Link to="/app" className={menuLink}>
            Explore First Five
          </Link>
        </nav>
      )}
    </header>
  );
}

export function MarketingFooter() {
  const link = "text-[14px] text-ink-soft hover:text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded";
  const head = "mb-3 text-[13px] font-semibold text-obsidian";
  return (
    <footer className="border-t border-sage/60 bg-ivory">
      <div className="mx-auto grid max-w-[1244px] gap-10 px-4 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo size="sm" />
          <p className="mt-3 text-[14px] leading-relaxed text-ink-soft">First Five. Find out why shoppers don't buy. Fix what gets in their way.</p>
          <p className="mt-4 text-[14px] leading-relaxed text-ink-muted">
            Built by The Builders: Hasmitha Rangaswamy and Sathish Babu.
          </p>
        </div>
        <nav aria-label="Product links" className="flex flex-col gap-2.5">
          <p className={head}>Product</p>
          <SectionLink hash="how" className={link}>
            How it works
          </SectionLink>
          <Link to="/judge" className={link}>
            Guided walkthrough
          </Link>
          <Link to="/app" className={link}>
            Explore the product
          </Link>
          <a href={DECK_URL} target="_blank" rel="noreferrer" className={link}>
            Pitch deck
          </a>
          <a href={VIDEO_URL} target="_blank" rel="noreferrer" className={link}>
            Product video
          </a>
        </nav>
        <nav aria-label="Research links" className="flex flex-col gap-2.5">
          <p className={head}>Research</p>
          <a href="https://baymard.com/lists/cart-abandonment-rate" target="_blank" rel="noreferrer" className={link}>
            Baymard Institute
          </a>
          <a href="https://community.shopify.com/t/why-am-i-getting-traffic-but-no-sales-on-my-online-store/47055" target="_blank" rel="noreferrer" className={link}>
            Shopify Community
          </a>
        </nav>
      </div>
      <div className="border-t border-sage/60">
        <div className="mx-auto flex max-w-[1244px] flex-col gap-2 px-4 py-4 text-[12px] text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} First Five. VELORA Skin is a fictional store used to show the product.</p>
          <nav aria-label="Legal" className="flex gap-4">
            <Link to="/privacy" className="rounded hover:text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              Privacy
            </Link>
            <Link to="/terms" className="rounded hover:text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              Terms
            </Link>
          </nav>
        </div>
      </div>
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
  { to: "/app/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/app/acquisition", label: "Acquisition", icon: BarChart3 },
  { to: "/app/journeys", label: "Shopper journeys", icon: Users },
  { to: "/app/feedback", label: "Customer feedback", icon: MessageSquareText },
  { to: "/app/opportunities", label: "Opportunities", icon: Lightbulb },
  { to: "/app/experiments", label: "Experiments", icon: FlaskConical },
  { to: "/app/websites", label: "Stores", icon: Store },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

/** Which nav item a workspace path belongs to; store tabs light the matching section instead of "Stores". */
function sectionOf(pathname: string): string | null {
  const tab = /^\/app\/websites\/[^/]+\/(overview|acquisition|feedback|opportunities|experiments|tests)/.exec(pathname)?.[1];
  if (tab) return tab === "tests" ? "/app/journeys" : `/app/${tab}`;
  if (/^\/app\/(tests|reports|journeys)(\/|$)/.test(pathname)) return "/app/journeys";
  return null;
}

export function AppLayout() {
  const { me, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  useEffect(() => setOpen(false), [location.pathname]);

  const isGuest = Boolean(me?.user.isGuest);
  // Guests explore the one sample store, so the store list and account settings stay out of their way.
  const links = [...NAV.filter((l) => !(isGuest && (l.to === "/app/settings" || l.to === "/app/websites"))), ...(me?.user.role === "superadmin" ? [{ to: "/app/admin", label: "Superadmin", icon: ShieldCheck }] : [])];
  const navItems = links.map((l) => (
    <NavLink
      key={l.to}
      to={l.to}
      className={({ isActive: routeActive }) => {
        const section = sectionOf(location.pathname);
        const isActive = section ? l.to === section : routeActive;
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
    window.location.replace("/login");
  };

  return (
    <div className="min-h-screen bg-canvas">
      {isGuest && <DemoBanner onResetting={setResetting} />}
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-content items-center gap-6 px-4 sm:px-6">
          <Logo to="/app" />
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="App">
            {navItems}
          </nav>
          <div className="ml-auto hidden items-center gap-3 xl:flex">
            {!isGuest && (
              <span className="max-w-[14rem] truncate text-sm text-ink-muted" title={me?.user.email}>
                {me?.user.name || me?.user.email}
              </span>
            )}
            {!isGuest && (
              <button onClick={signOut} className={buttonClass("ghost", "sm")}>
                <LogOut className="h-4 w-4" aria-hidden /> Log out
              </button>
            )}
          </div>
          <button
            className="ml-auto rounded-md p-2 text-ink-soft hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent xl:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <nav id="mobile-nav" className="space-y-1 border-t border-line px-4 py-3 xl:hidden" aria-label="App">
            {navItems}
            {!isGuest && (
              <button onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-ink-soft hover:bg-slate-100">
                <LogOut className="h-4 w-4" aria-hidden /> Log out
              </button>
            )}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-content px-4 py-8 sm:px-6 sm:py-10">
        {resetting ? (
          <p role="status" className="text-ink-muted">
            Resetting the sample store
          </p>
        ) : (
          <Outlet />
        )}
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

