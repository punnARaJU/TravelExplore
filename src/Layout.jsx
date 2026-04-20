import React, { useEffect, useRef, useState } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Compass,
  House,
  Camera,
  UserRound,
  Settings,
  Search,
  MoonStar,
  SunMedium,
  PlaneTakeoff,
  Sparkles
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { travelExplore } from "@/api/travelExploreClient";
import SearchOverlay from "./components/SearchOverlay";
import NotificationBell from "./components/notifications/NotificationBell";

const scrollPositions = {};

const navItems = [
  { name: 'Command', icon: House, page: 'Home', description: 'Overview' },
  { name: 'Stories', icon: Camera, page: 'PhotoFeed', description: 'Media feed' },
  { name: 'Identity', icon: UserRound, page: 'Profile', description: 'Traveler profile' },
  { name: 'System', icon: Settings, page: 'Settings', description: 'Preferences' }
];

function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export default function Layout({ children, currentPageName }) {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');
  const [searchOpen, setSearchOpen] = useState(false);
  const mainRef = useRef(null);
  const prevPageRef = useRef(currentPageName);

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;

    const saved = scrollPositions[currentPageName] ?? 0;
    el.scrollTop = saved;

    return () => {
      scrollPositions[prevPageRef.current] = el.scrollTop;
      prevPageRef.current = currentPageName;
    };
  }, [currentPageName]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => travelExplore.auth.me()
  });

  return (
    <div className="v2-shell relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute left-[-10%] top-[-10%] h-80 w-80 rounded-full bg-teal-400/20 blur-3xl dark:bg-teal-400/10" />
        <div className="absolute right-[-6%] top-[15%] h-72 w-72 rounded-full bg-amber-300/25 blur-3xl dark:bg-amber-300/10" />
        <div className="absolute bottom-[-8%] left-[18%] h-96 w-96 rounded-full bg-sky-400/15 blur-3xl dark:bg-sky-400/10" />
      </div>

      <style>{`
        html { overscroll-behavior: none; }
        body { overscroll-behavior: none; }
        * { -webkit-tap-highlight-color: transparent; }
      `}</style>

      <header
        className="fixed inset-x-0 top-0 z-50 px-3 py-3 sm:px-6"
        style={{ paddingTop: `calc(0.75rem + env(safe-area-inset-top))` }}
      >
        <div className="v2-panel mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-5">
          <Link to={createPageUrl('Home')} className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 via-cyan-500 to-amber-400 text-white shadow-lg shadow-teal-500/25">
              <Compass className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold uppercase tracking-[0.28em] text-slate-500 dark:text-slate-400">
                TravelTrack V2
              </p>
              <p className="truncate text-lg font-semibold text-slate-900 dark:text-white">Journey Command</p>
            </div>
          </Link>

          <nav className="hidden flex-1 items-center justify-center gap-2 lg:flex">
            {navItems.map((item) => {
              const active = currentPageName === item.page;
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  className={cn(
                    "group flex items-center gap-3 rounded-2xl px-4 py-3 transition-all duration-200",
                    active
                      ? "bg-slate-950 text-white shadow-lg shadow-slate-950/10 dark:bg-white dark:text-slate-950"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  <div className="leading-tight">
                    <div className="text-sm font-semibold">{item.name}</div>
                    <div className={cn("text-xs", active ? "text-white/75 dark:text-slate-700" : "text-slate-400 dark:text-slate-500")}>
                      {item.description}
                    </div>
                  </div>
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex h-11 items-center gap-2 rounded-2xl border border-white/50 bg-white/60 px-4 text-sm font-medium text-slate-600 transition hover:bg-white dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search</span>
            </button>
            <NotificationBell />
            <button
              onClick={() => setDarkMode((value) => !value)}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/50 bg-white/60 text-slate-600 transition hover:bg-white dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              {darkMode ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
            </button>
            {user && (
              <Link
                to={createPageUrl('Profile')}
                className="hidden items-center gap-3 rounded-[20px] border border-white/50 bg-white/60 px-3 py-2 text-left transition hover:bg-white dark:border-white/10 dark:bg-slate-950/40 dark:hover:bg-slate-900 sm:flex"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 to-teal-600 text-sm font-bold text-white dark:from-amber-300 dark:to-teal-500 dark:text-slate-950">
                  {user.full_name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">{user.full_name || 'Traveler'}</div>
                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
                </div>
              </Link>
            )}
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />

      <main
        ref={mainRef}
        className="relative z-10 h-[100dvh] overflow-y-auto px-3 pb-28 pt-28 sm:px-6 sm:pb-10"
        style={{ paddingTop: `calc(7rem + env(safe-area-inset-top))` }}
      >
        <div className="mx-auto flex max-w-7xl gap-6">
          <aside className="hidden w-72 shrink-0 xl:block">
            <div className="sticky top-28 space-y-5">
              <div className="v2-panel p-5">
                <div className="v2-chip mb-4">
                  <PlaneTakeoff className="h-3.5 w-3.5" />
                  Control center
                </div>
                <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">Operate every trip from one calm, premium workspace.</h2>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  Track journeys, bookings, budgets, traveler identity, and photo stories without jumping between disconnected screens.
                </p>
                <div className="mt-5 space-y-3">
                  <div className="v2-metric">
                    <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400 dark:text-slate-500">Mode</div>
                    <div className="mt-2 text-base font-semibold text-slate-900 dark:text-white">Executive trip planning</div>
                  </div>
                  <div className="v2-metric">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                      <Sparkles className="h-4 w-4 text-amber-500" />
                      V2 design language active
                    </div>
                    <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      Editorial typography, layered surfaces, and dashboard-grade navigation.
                    </div>
                  </div>
                </div>
              </div>

              <div className="v2-panel-soft p-3">
                {navItems.map((item) => {
                  const active = currentPageName === item.page;
                  return (
                    <Link
                      key={item.page}
                      to={createPageUrl(item.page)}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl px-4 py-3 transition-colors",
                        active
                          ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                          : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      <div>
                        <div className="text-sm font-semibold">{item.name}</div>
                        <div className={cn("text-xs", active ? "text-white/70 dark:text-slate-700" : "text-slate-400 dark:text-slate-500")}>
                          {item.description}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </aside>

          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-50 px-3 pb-3 pt-2 lg:hidden"
        style={{ paddingBottom: `calc(0.75rem + env(safe-area-inset-bottom))` }}
      >
        <div className="v2-panel mx-auto flex max-w-xl items-center justify-around px-2 py-2">
          {navItems.map((item) => {
            const active = currentPageName === item.page;
            return (
              <Link
                key={item.page}
                to={createPageUrl(item.page)}
                className={cn(
                  "flex min-w-16 flex-col items-center gap-1 rounded-2xl px-3 py-2 text-center transition-colors",
                  active
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                    : "text-slate-500 dark:text-slate-300"
                )}
              >
                <item.icon className="h-4 w-4" />
                <span className="text-[11px] font-semibold">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

