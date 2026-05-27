import React, { useEffect, useState, useRef } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Compass, User, Home, Moon, Sun, Search, Settings, Camera, Globe, LogOut } from "lucide-react";
import { motion } from "framer-motion";
import SearchOverlay from "./components/SearchOverlay";
import NotificationBell from "./components/notifications/NotificationBell";
import { useAuth } from "@/lib/AuthContext";

// Haptic feedback helper (works on iOS/Android via Vibration API)
const haptic = (style = 'light') => {
  if (navigator.vibrate) {
    const patterns = { light: 10, medium: 20, heavy: 40 };
    navigator.vibrate(patterns[style] ?? 10);
  }
};

const scrollPositions = {};

export default function Layout({ children, currentPageName }) {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') !== 'false');
  const mainRef = useRef(null);
  const prevPageRef = useRef(currentPageName);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();

  const handleSignOut = async () => {
    try {
      await logout(true);
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  };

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

  // Track scroll for navbar transparency
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 20);
    el.addEventListener('scroll', onScroll);
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  const [searchOpen, setSearchOpen] = useState(false);

  // Register service worker for offline/PWA support
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const navItems = [
    { name: 'Home', icon: Home, page: 'Home' },
    { name: 'Map', icon: Globe, page: 'MapExplorer' },
    { name: 'Feed', icon: Camera, page: 'PhotoFeed' },
    { name: 'Profile', icon: User, page: 'Profile' },
    { name: 'Settings', icon: Settings, page: 'Settings' },
  ];

  const isActive = (page) => currentPageName === page;

  return (
    <div className="min-h-screen bg-slate-950 dark:bg-slate-950 overscroll-none">
      <style>{`
        html { overscroll-behavior: none; }
        body { overscroll-behavior: none; background: #020617; }
        * { -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(52,211,153,0.3); border-radius: 4px; }
        /* iOS standalone mode full-screen */
        @media all and (display-mode: standalone) {
          body { background: #020617; }
        }
        /* Prevent iOS rubber-band scroll on the root */
        #root { position: fixed; width: 100%; height: 100dvh; overflow: hidden; }
        /* Native-feel active states for tappable elements */
        a:active, button:active { opacity: 0.75; transform: scale(0.97); }
        /* Android ripple-like effect */
        @media (hover: none) {
          a, button { transition: opacity 0.1s, transform 0.1s; }
        }
        /* Hide scrollbar on mobile for cleaner native look */
        @media (max-width: 640px) {
          ::-webkit-scrollbar { display: none; }
        }
      `}</style>

      {/* Top Nav */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 select-none transition-all duration-300"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          background: scrolled
            ? 'rgba(2,6,23,0.85)'
            : 'rgba(2,6,23,0.4)',
          backdropFilter: 'blur(20px)',
          borderBottom: scrolled ? '1px solid rgba(52,211,153,0.1)' : '1px solid transparent',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to={createPageUrl(isAuthenticated ? 'Home' : 'Login')} className="flex items-center gap-3 group">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                style={{
                  background: 'linear-gradient(135deg, #059669, #0d9488)',
                  boxShadow: '0 4px 20px rgba(5,150,105,0.4)',
                }}
              >
                <Compass className="h-5 w-5 text-white" />
              </div>
              <span className="font-black text-xl text-white tracking-tight">
                Travel<span className="text-emerald-400">Bag</span>
              </span>
            </Link>

            {/* Desktop Nav */}
            {isAuthenticated && (
              <div className="hidden sm:flex items-center gap-1 bg-white/5 rounded-2xl p-1 border border-white/10">
                {navItems.map((item) => (
                  <Link
                    key={item.page}
                    to={createPageUrl(item.page)}
                    className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                      isActive(item.page)
                        ? 'text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {isActive(item.page) && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute inset-0 rounded-xl"
                        style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      />
                    )}
                    <item.icon className="h-4 w-4 relative z-10" />
                    <span className="relative z-10">{item.name}</span>
                  </Link>
                ))}
              </div>
            )}

            {/* Right actions */}
            <div className="flex items-center gap-2">
              {isAuthenticated && (
                <>
                  <button
                    onClick={() => setSearchOpen(true)}
                    className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                  <NotificationBell />
                </>
              )}
              <button
                onClick={() => setDarkMode(d => !d)}
                className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              {user ? (
                <>
                  <Link
                    to={createPageUrl('Profile')}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm hover:scale-110 transition-transform"
                    style={{
                      background: 'linear-gradient(135deg, #34d399, #0d9488)',
                      boxShadow: '0 4px 15px rgba(52,211,153,0.35)',
                    }}
                  >
                    {user.full_name?.[0]?.toUpperCase() || 'U'}
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="p-2.5 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    title="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <Link
                  to={createPageUrl('Login')}
                  className="px-3 py-1.5 rounded-lg text-sm font-semibold text-white transition-all hover:scale-105"
                  style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Nav */}
      {isAuthenticated && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-50 sm:hidden select-none"
          style={{
            paddingBottom: 'env(safe-area-inset-bottom)',
            background: 'rgba(2,6,23,0.92)',
            backdropFilter: 'blur(20px)',
            borderTop: '1px solid rgba(52,211,153,0.1)',
          }}
        >
          <div className="flex items-center justify-around py-2">
            {navItems.map((item) => (
              <Link
                key={item.page}
                to={createPageUrl(item.page)}
                onClick={() => haptic('light')}
                className="relative flex flex-col items-center gap-1 px-3 py-2 transition-all min-w-[52px]"
              >
                {isActive(item.page) && (
                  <motion.div
                    layoutId="activeMobileNav"
                    className="absolute inset-0 rounded-xl"
                    style={{ background: 'rgba(5,150,105,0.2)' }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <motion.div
                  animate={isActive(item.page) ? { scale: 1.15, y: -1 } : { scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className="relative z-10"
                >
                  <item.icon className={`h-5 w-5 transition-colors ${isActive(item.page) ? 'text-emerald-400' : 'text-slate-500'}`} />
                </motion.div>
                <span className={`text-[10px] font-semibold relative z-10 transition-colors ${isActive(item.page) ? 'text-emerald-400' : 'text-slate-600'}`}>{item.name}</span>
              </Link>
            ))}
            <button
              onClick={() => { haptic('light'); setSearchOpen(true); }}
              className="flex flex-col items-center gap-1 px-3 py-2 text-slate-500 transition-colors min-w-[52px]"
            >
              <Search className="h-5 w-5" />
              <span className="text-[10px] font-semibold">Search</span>
            </button>
          </div>
        </nav>
      )}

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Main Content */}
      <main
        ref={mainRef}
        className="overflow-y-auto"
        style={{
          paddingTop: `calc(4rem + env(safe-area-inset-top))`,
          height: '100dvh',
          paddingBottom: isAuthenticated
            ? 'calc(4rem + env(safe-area-inset-bottom))'
            : 'env(safe-area-inset-bottom)',
          paddingLeft: 'env(safe-area-inset-left)',
          paddingRight: 'env(safe-area-inset-right)',
        }}
      >
        {children}
      </main>
    </div>
  );
}
