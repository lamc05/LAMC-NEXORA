'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { MODULES } from '@/lib/modules';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

export interface ShellProfile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  role: string;
}

function Brand({ subtitle = true }: { subtitle?: boolean }) {
  return (
    <Link href="/dashboard" className="group flex items-center gap-3" aria-label="LAMC NEXORA dashboard">
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white shadow-glow transition duration-300 group-hover:scale-105">
        <Sparkles className="h-5 w-5" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-bold tracking-[0.14em] text-white">LAMC NEXORA</span>
        {subtitle ? (
          <span className="block text-[10px] font-medium uppercase tracking-[0.22em] text-slate-500">
            One ecosystem
          </span>
        ) : null}
      </span>
    </Link>
  );
}

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
  badge,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  badge?: number;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition duration-200',
        active
          ? 'bg-gradient-to-r from-brand-500/25 to-cyan-500/10 text-white shadow-[inset_0_0_0_1px_rgba(138,120,255,0.28)]'
          : 'text-slate-400 hover:bg-white/[0.05] hover:text-white',
      )}
    >
      <Icon
        className={cn('h-4 w-4 shrink-0', active ? 'text-brand-200' : 'text-slate-500 group-hover:text-slate-300')}
        aria-hidden
      />
      <span className="flex-1 truncate">{label}</span>
      {badge && badge > 0 ? (
        <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
          {badge > 99 ? '99+' : badge}
        </span>
      ) : null}
    </Link>
  );
}

function SidebarContent({
  profile,
  unread,
  pathname,
  onNavigate,
}: {
  profile: ShellProfile;
  unread: number;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="mb-6">
        <Brand />
      </div>

      <nav className="flex flex-1 flex-col gap-6 overflow-y-auto pr-1">
        <div className="space-y-1">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Platform
          </p>
          <NavItem
            href="/dashboard"
            label="Dashboard"
            icon={LayoutDashboard}
            active={isActivePath(pathname, '/dashboard')}
            onNavigate={onNavigate}
          />
        </div>

        <div className="space-y-1">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Modules
          </p>
          {MODULES.map((module) => (
            <NavItem
              key={module.key}
              href={module.href}
              label={module.name}
              icon={module.icon}
              active={isActivePath(pathname, module.href)}
              onNavigate={onNavigate}
            />
          ))}
        </div>

        <div className="space-y-1">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            You
          </p>
          <NavItem
            href="/search"
            label="Search"
            icon={Search}
            active={isActivePath(pathname, '/search')}
            onNavigate={onNavigate}
          />
          <NavItem
            href="/notifications"
            label="Notifications"
            icon={Bell}
            active={isActivePath(pathname, '/notifications')}
            badge={unread}
            onNavigate={onNavigate}
          />
          <NavItem
            href={`/u/${profile.username}`}
            label="My profile"
            icon={UserRound}
            active={pathname === `/u/${profile.username}`}
            onNavigate={onNavigate}
          />
          <NavItem
            href="/settings"
            label="Settings"
            icon={Settings}
            active={isActivePath(pathname, '/settings')}
            onNavigate={onNavigate}
          />
        </div>
      </nav>

      <div className="mt-4 border-t border-white/[0.06] pt-4">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar src={profile.avatar_url} name={profile.display_name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{profile.display_name}</p>
            <p className="truncate text-xs text-slate-500">@{profile.username}</p>
          </div>
        </div>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

const mobileTabs = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/nexora', label: 'NEXORA', icon: MODULES[0].icon },
  { href: '/minds', label: 'MINDS', icon: MODULES[3].icon },
  { href: '/orbit', label: 'ORBIT', icon: MODULES[5].icon },
];

export function AppShell({
  profile,
  unread,
  children,
}: {
  profile: ShellProfile;
  unread: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="min-h-screen lg:flex">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/[0.06] bg-ink-950/80 p-5 backdrop-blur-xl lg:flex xl:w-72">
        <SidebarContent profile={profile} unread={unread} pathname={pathname} />
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-80 max-w-[86vw] animate-fade-in overflow-y-auto border-r border-white/10 bg-ink-900 p-5">
            <div className="mb-4 flex items-center justify-between">
              <Brand />
              <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Close menu">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <SidebarContent
              profile={profile}
              unread={unread}
              pathname={pathname}
              onNavigate={() => setOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <div className="flex min-h-screen w-full flex-col lg:pl-64 xl:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/[0.06] bg-ink-950/70 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button type="button" className="icon-button lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-4 w-4" aria-hidden />
          </button>
          <div className="lg:hidden">
            <Brand subtitle={false} />
          </div>

          <form action="/search" method="get" className="relative ml-auto hidden w-full max-w-xs md:block" role="search">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
            <input
              type="search"
              name="q"
              placeholder="Search everything..."
              aria-label="Search everything"
              className="input-base h-10 pl-9"
            />
          </form>

          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <Link href="/search" className="icon-button md:hidden" aria-label="Search">
              <Search className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="/notifications" className="icon-button relative" aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}>
              <Bell className="h-4 w-4" aria-hidden />
              {unread > 0 ? (
                <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unread > 99 ? '99+' : unread}
                </span>
              ) : null}
            </Link>
            <Link
              href={`/u/${profile.username}`}
              className="hidden items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] py-1.5 pl-1.5 pr-3 transition hover:border-white/[0.15] hover:bg-white/[0.06] sm:flex"
            >
              <Avatar src={profile.avatar_url} name={profile.display_name} size="sm" />
              <span className="max-w-[140px] truncate text-sm text-slate-200">{profile.display_name}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>

        <nav
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/[0.07] bg-ink-950/90 backdrop-blur-xl lg:hidden"
          aria-label="Primary mobile navigation"
        >
          {mobileTabs.map((tab) => {
            const active = isActivePath(pathname, tab.href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-medium transition',
                  active ? 'text-white' : 'text-slate-500 hover:text-slate-200',
                )}
              >
                <Icon className={cn('h-5 w-5', active ? 'text-brand-200' : '')} aria-hidden />
                {tab.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-medium text-slate-500 transition hover:text-slate-200"
          >
            <Menu className="h-5 w-5" aria-hidden />
            More
          </button>
        </nav>
      </div>
    </div>
  );
}
