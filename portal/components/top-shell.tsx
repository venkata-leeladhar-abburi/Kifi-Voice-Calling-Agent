"use client";

// The portal layout (sage design).
// - Dashboard: top bar with brand, account pill, pill tabs, Book, reminders and the full menu.
// - Every other page: a sidebar in the same style as the menu (collapsible to icons) and a slim top bar with
//   where you are, search, Book and reminders.
import { Suspense, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell, CalendarPlus, ChevronRight, ChevronsUpDown, Cross, KeyRound, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { GlobalSearch } from "@/components/global-search";
import { useStaff } from "@/components/staff-provider";
import { UserMenu } from "@/components/user-menu";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { NAV, isActive } from "@/components/nav-items";
import { ROLE_LABEL, initials } from "@/lib/format";
import { SIDEBAR_COOKIE } from "@/lib/sidebar";
import { greetingIST } from "@/lib/time";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Dashboard" },
  { href: "/appointments", label: "Appointments" },
  { href: "/patients", label: "Patients" },
  { href: "/schedule", label: "Doctors" },
  { href: "/calls", label: "Calls" },
  { href: "/reports", label: "Reports" },
];

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const iconButton = cn(
  "inline-flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-white text-foreground/75 transition-colors hover:text-foreground hover:shadow-[0_1px_3px_rgb(20_21_19/0.08)]",
  focus,
);

function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return scrolled;
}

function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      Skip to main content
    </a>
  );
}

function BookButton({ className }: { className?: string }) {
  return (
    <Link
      href="/book"
      className={cn(
        "inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-[12px] bg-[var(--forest)] text-[15px] font-medium text-white transition-colors hover:bg-[#1b3113] sm:w-auto sm:px-4",
        focus,
        className,
      )}
    >
      <CalendarPlus className="size-[18px]" strokeWidth={1.75} aria-hidden />
      <span className="sr-only sm:not-sr-only">Book</span>
    </Link>
  );
}

export function TopShell({
  hospitalName, initialCollapsed = false, activeHref, children,
}: { hospitalName: string; initialCollapsed?: boolean; activeHref?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const current = activeHref ?? pathname;
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const scrolled = useScrolled();
  const dashboard = current === "/";

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
  }

  const menu = (
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetContent
        side={dashboard ? "right" : "left"}
        showCloseButton={false}
        className={cn(
          "w-full gap-0 overscroll-contain bg-background p-0",
          dashboard ? "border-l-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[440px]" : "border-r-0 data-[side=left]:w-full data-[side=left]:sm:max-w-[420px]",
        )}
      >
        <MenuPanel hospitalName={hospitalName} pathname={current} onClose={() => setMenuOpen(false)} />
      </SheetContent>
    </Sheet>
  );

  /* ───────── Dashboard: the approved top-bar design ───────── */
  if (dashboard) {
    return (
      <div className="min-h-dvh">
        <SkipLink />
        <header
          className={cn(
            "sticky top-0 z-40 transition-[background-color,box-shadow] duration-200",
            scrolled ? "bg-background/92 shadow-[0_1px_0_rgb(20_21_19/0.06)] backdrop-blur-md" : "bg-background",
          )}
        >
          <div className="mx-auto flex max-w-[1920px] items-center gap-3 px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex items-center gap-2">
              <Link href="/" className={cn("inline-flex size-11 items-center justify-center rounded-[12px] bg-[var(--sage)] text-white", focus)} aria-label={`${hospitalName}, Dashboard`}>
                <Cross className="size-5 fill-white" strokeWidth={0} />
              </Link>
              <UserMenu variant="pill" />
            </div>

            <nav aria-label="Main" className="mx-auto hidden lg:block">
              <ul className="flex h-12 items-center gap-0.5 rounded-[16px] bg-white p-1">
                {TABS.map((t) => {
                  const active = isActive(current, t.href);
                  return (
                    <li key={t.href}>
                      <Link
                        href={t.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "inline-flex h-10 items-center rounded-[12px] px-4 text-[15px] font-medium transition-colors",
                          active ? "bg-primary text-primary-foreground" : "text-foreground/65 hover:bg-[var(--tile)] hover:text-foreground",
                          focus,
                        )}
                      >
                        {t.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="ml-auto flex items-center gap-2 lg:ml-0">
              <div className="hidden w-60 2xl:block">
                <Suspense fallback={<div className="h-11" />}>
                  <GlobalSearch compact />
                </Suspense>
              </div>
              <BookButton />
              <Link href="/reminders" className={iconButton} aria-label="Reminders">
                <Bell className="size-[19px]" strokeWidth={1.75} />
              </Link>
              <button type="button" onClick={() => setMenuOpen(true)} className={iconButton} aria-label="Open the full menu">
                <Menu className="size-[19px]" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto max-w-[1920px] px-4 pt-2 pb-16 outline-none sm:px-6">
          {children}
        </main>
        {menu}
      </div>
    );
  }

  /* ───────── Every other page: sidebar + slim top bar ───────── */
  const crumb = crumbFor(current);
  return (
    <div className="flex min-h-dvh">
      <SkipLink />
      <aside
        aria-label="Sidebar"
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block",
          collapsed ? "w-[92px]" : "w-[288px]",
        )}
      >
        <Sidebar hospitalName={hospitalName} pathname={current} collapsed={collapsed} onToggle={toggleCollapsed} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            "sticky top-0 z-30 transition-[background-color,box-shadow] duration-200",
            scrolled ? "bg-background/92 shadow-[0_1px_0_rgb(20_21_19/0.06)] backdrop-blur-md" : "bg-background",
          )}
        >
          <div className="flex items-center gap-3 py-3 pr-4 pl-4 sm:pr-6 lg:pl-3">
            <button type="button" onClick={() => setMenuOpen(true)} className={cn(iconButton, "lg:hidden")} aria-label="Open the menu">
              <Menu className="size-[19px]" strokeWidth={1.75} />
            </button>
            {crumb ? (
              <div className="flex min-w-0 items-center gap-3">
                <span className="hidden size-11 shrink-0 items-center justify-center rounded-[12px] bg-white text-foreground/80 sm:inline-flex" aria-hidden>
                  <crumb.icon className="size-[18px]" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-xs text-muted-foreground">{crumb.group}</span>
                  <span className="flex items-center gap-1.5 text-base font-semibold">
                    {crumb.detail ? (
                      <>
                        <Link href={crumb.href} className="truncate hover:text-primary hover:underline">{crumb.label}</Link>
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span className="truncate">Details</span>
                      </>
                    ) : (
                      <span className="truncate">{crumb.label}</span>
                    )}
                  </span>
                </span>
              </div>
            ) : null}
            <div className="ml-auto hidden w-full max-w-[440px] md:block">
              <Suspense fallback={<div className="h-11" />}>
                <GlobalSearch compact />
              </Suspense>
            </div>
            <div className="ml-auto flex items-center gap-2 md:ml-0">
              <BookButton />
              <Link href="/reminders" className={iconButton} aria-label="Reminders">
                <Bell className="size-[19px]" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="min-w-0 flex-1 px-4 pt-1 pb-16 outline-none sm:px-6 lg:pl-3">
          {children}
        </main>
      </div>
      {menu}
    </div>
  );
}

/** Where you are, for the slim top bar: the menu group, the page, and "Details" on a record page. */
function crumbFor(pathname: string): { group: string; label: string; href: string; icon: LucideIcon; detail: boolean } | null {
  for (const g of NAV) {
    for (const it of g.items) {
      if (it.href !== "/" && isActive(pathname, it.href)) {
        return { group: g.label, label: it.label, href: it.href, icon: it.icon, detail: pathname !== it.href };
      }
    }
  }
  if (pathname.startsWith("/account")) return { group: "Account", label: "Change password", href: "/account/password", icon: KeyRound, detail: false };
  return null;
}

/* ───────── Sidebar (pages other than the dashboard) ───────── */

function Sidebar({ hospitalName, pathname, collapsed, onToggle }: { hospitalName: string; pathname: string; collapsed: boolean; onToggle: () => void }) {
  const staff = useStaff();
  const toggle = (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!collapsed}
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar to icons"}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/20 transition-colors hover:bg-white/25 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
    >
      {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
    </button>
  );

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className={cn("asha-surface shrink-0 rounded-[22px] text-white", collapsed ? "px-2.5 py-3" : "p-3.5")}>
        <div className={cn("flex items-center gap-3", collapsed && "flex-col")}>
          <Link
            href="/"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-white/15 ring-1 ring-white/25 transition-colors hover:bg-white/25 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
            aria-label={`${hospitalName}, Dashboard`}
          >
            <Cross className="size-5 fill-white" strokeWidth={0} />
          </Link>
          {collapsed ? null : (
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[15px] font-semibold">{hospitalName}</span>
              <span className="mt-0.5 block text-xs text-white/75">Staff portal</span>
            </span>
          )}
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>{toggle}</TooltipTrigger>
              <TooltipContent side="right">Expand sidebar</TooltipContent>
            </Tooltip>
          ) : toggle}
        </div>
      </div>

      <nav aria-label="Main" className="scroll-quiet min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
        <NavList pathname={pathname} role={staff.role} variant="sidebar" collapsed={collapsed} />
      </nav>

      <AccountCard collapsed={collapsed} />
    </div>
  );
}

function AccountCard({ collapsed }: { collapsed: boolean }) {
  const staff = useStaff();
  const [pending, startTransition] = useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex w-full shrink-0 items-center gap-3 rounded-[18px] bg-card p-2 text-left transition-colors hover:bg-white data-[state=open]:bg-white",
          focus,
          collapsed && "justify-center",
        )}
        aria-label={`Account menu, ${staff.fullName}`}
      >
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--forest)] text-sm font-semibold text-white" aria-hidden>
          {initials(staff.fullName)}
        </span>
        {collapsed ? null : (
          <>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[15px] font-semibold">{staff.fullName}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{ROLE_LABEL[staff.role]}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={collapsed ? "right" : "top"} align={collapsed ? "end" : "start"} className="w-64">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-semibold">{staff.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{staff.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account/password">
            <KeyRound /> Change password
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={pending}
          onSelect={(e) => {
            e.preventDefault();
            startTransition(() => signOut());
          }}
        >
          <LogOut /> {pending ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ───────── The page list, shared by the sidebar and the menu panel ───────── */

function NavList({
  pathname, role, variant, collapsed = false, onNavigate,
}: { pathname: string; role: "admin" | "reception"; variant: "sidebar" | "sheet"; collapsed?: boolean; onNavigate?: () => void }) {
  const compact = variant === "sidebar";
  return (
    <>
      {NAV.filter((g) => !g.adminOnly || role === "admin").map((group, gi) => (
        <div key={group.label} className={cn(gi > 0 && (compact ? "mt-3" : "mt-4"), gi === 0 && !compact && "mt-1")}>
          {collapsed ? (
            gi > 0 ? <div className="mx-auto mb-3 h-px w-8 bg-[#d6d7d3]" aria-hidden /> : null
          ) : (
            <p className="px-3 pb-2 text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase">{group.label}</p>
          )}
          <ul className={cn("overflow-hidden rounded-[18px] bg-card", compact ? "grid gap-0.5 p-1.5" : "divide-y divide-[#ececea]")}>
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              const link = (
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset",
                    compact ? "h-11 gap-3 rounded-[12px] px-1.5" : "h-[60px] gap-3.5 px-3",
                    collapsed && "justify-center px-0",
                    active ? "bg-white" : "hover:bg-white focus-visible:bg-white",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center justify-center transition-colors",
                      compact ? "size-8 rounded-[10px]" : "size-10 rounded-[12px]",
                      active ? "bg-primary text-primary-foreground" : "bg-[var(--tile)] text-foreground/75 group-hover:bg-accent group-hover:text-accent-foreground",
                    )}
                  >
                    <item.icon className={compact ? "size-4" : "size-[18px]"} strokeWidth={1.9} aria-hidden />
                  </span>
                  {collapsed ? (
                    <span className="sr-only">{item.label}</span>
                  ) : (
                    <span className={cn("flex-1 truncate", compact ? "text-[15px]" : "text-base", active ? "font-semibold" : "font-medium text-foreground/85")}>
                      {item.label}
                    </span>
                  )}
                  {!collapsed && !compact ? (
                    <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none" aria-hidden />
                  ) : null}
                  {!collapsed && compact && active ? <span className="mr-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden /> : null}
                </Link>
              );
              return (
                <li key={item.href}>
                  {collapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>{link}</TooltipTrigger>
                      <TooltipContent side="right">{item.label}</TooltipContent>
                    </Tooltip>
                  ) : link}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}

/* ───────── The full menu panel (dashboard ☰, and the phone menu) ───────── */

function MenuPanel({ hospitalName, pathname, onClose }: { hospitalName: string; pathname: string; onClose: () => void }) {
  const staff = useStaff();
  const [pending, startTransition] = useTransition();
  const firstName = staff.fullName.split(" ")[0];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="p-3">
        <div className="asha-surface rounded-[22px] p-5 text-white">
          <div className="flex items-center justify-between">
            <span className="inline-flex size-11 items-center justify-center rounded-[12px] bg-white/15 ring-1 ring-white/25" aria-hidden>
              <Cross className="size-5 fill-white" strokeWidth={0} />
            </span>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex size-10 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 transition-colors hover:bg-white/25 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
              aria-label="Close menu"
            >
              <X className="size-5" />
            </button>
          </div>
          <SheetTitle className="mt-6 text-[28px] leading-tight font-semibold tracking-[-0.02em] text-white">
            {greetingIST()}, {firstName}
          </SheetTitle>
          <SheetDescription className="mt-1 text-base text-white/80">
            {ROLE_LABEL[staff.role]} · {hospitalName}
          </SheetDescription>
          <div className="mt-5">
            <Suspense fallback={<div className="h-11" />}>
              <GlobalSearch />
            </Suspense>
          </div>
        </div>
      </div>

      <nav aria-label="All pages" className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        <NavList pathname={pathname} role={staff.role} variant="sheet" onNavigate={onClose} />
      </nav>

      <div className="grid grid-cols-2 gap-2 border-t border-[#dcdcd9] p-3">
        <Link
          href="/account/password"
          onClick={onClose}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-white text-sm font-medium transition-colors hover:bg-[var(--tile)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <KeyRound className="size-4" aria-hidden /> Change password
        </Link>
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => signOut())}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-[var(--forest)] text-sm font-medium text-white transition-colors hover:bg-[#1b3113] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
        >
          <LogOut className="size-4" aria-hidden /> {pending ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </div>
  );
}
