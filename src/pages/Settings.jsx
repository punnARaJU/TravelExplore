import React, { useEffect, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useQuery } from "@tanstack/react-query";
import {
  Moon,
  Sun,
  Shield,
  Trash2,
  LogOut,
  ChevronRight,
  Palette,
  Globe,
  Info,
  Sparkles,
  BellRing,
  LayoutGrid
} from "lucide-react";
import NotificationPreferences from "../components/notifications/NotificationPreferences";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { motion } from "framer-motion";

function SettingRow({ icon: Icon, label, description, right, tone = "default" }) {
  const toneClass =
    tone === "danger"
      ? "border-red-200/70 bg-red-50/70 dark:border-red-500/20 dark:bg-red-500/10"
      : "border-slate-200/70 bg-white/70 dark:border-white/10 dark:bg-slate-950/35";

  return (
    <div className={`flex items-center gap-4 rounded-[24px] border p-4 ${toneClass}`}>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white dark:bg-white dark:text-slate-950">
        <Icon className="h-5 w-5 text-teal-500 dark:text-teal-300" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">{label}</p>
        {description && <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p>}
      </div>
      {right}
    </div>
  );
}

export default function Settings() {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');
  const [notifications, setNotifications] = useState(() => localStorage.getItem('notifications') !== 'false');
  const [compactView, setCompactView] = useState(() => localStorage.getItem('compactView') === 'true');

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => travelExplore.auth.me()
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('notifications', notifications);
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('compactView', compactView);
  }, [compactView]);

  return (
    <div className="space-y-6">
      <section className="v2-panel relative overflow-hidden p-6 sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.2),transparent_22%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(30,41,59,0.94)_45%,rgba(14,165,233,0.74))]" />
        <div className="absolute bottom-[-4rem] right-[10%] h-44 w-44 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <div>
            <div className="v2-chip w-fit border-white/15 bg-white/10 text-white">
              <Sparkles className="h-3.5 w-3.5" />
              System controls
            </div>
            <h1 className="mt-5 text-4xl font-semibold text-white sm:text-5xl">Tune the product to match your operating style.</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/78">
              Configure appearance, notification behavior, privacy posture, and account controls from one premium settings surface.
            </p>
            {user && <p className="mt-5 text-sm font-medium text-white/70">{user.full_name} | {user.email}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <div className="rounded-[26px] border border-white/15 bg-white/10 p-5 text-white backdrop-blur-sm">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                {darkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              </div>
              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-white/60">Theme mode</div>
              <div className="mt-2 text-lg font-semibold">{darkMode ? 'Dark cabin' : 'Light cabin'}</div>
            </div>
            <div className="rounded-[26px] border border-white/15 bg-slate-950/35 p-5 text-white backdrop-blur-sm">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                <BellRing className="h-5 w-5" />
              </div>
              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-white/60">Notifications</div>
              <div className="mt-2 text-lg font-semibold">{notifications ? 'Enabled' : 'Muted'}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <section className="v2-panel p-6">
            <div className="mb-5">
              <h2 className="text-3xl font-semibold text-slate-900 dark:text-white">Appearance</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Adjust the product presentation, density, and local workspace feel.
              </p>
            </div>
            <div className="space-y-4">
              <SettingRow
                icon={darkMode ? Moon : Sun}
                label="Dark mode"
                description="Switch between bright editorial surfaces and a lower-light travel operations theme."
                right={<Switch checked={darkMode} onCheckedChange={setDarkMode} />}
              />
              <SettingRow
                icon={LayoutGrid}
                label="Compact cards"
                description="Keep more journeys visible at once when browsing large travel portfolios."
                right={<Switch checked={compactView} onCheckedChange={setCompactView} />}
              />
              <SettingRow
                icon={Palette}
                label="Visual language"
                description="V2 premium dashboard styling is active across the product."
                right={<ChevronRight className="h-4 w-4 text-slate-300" />}
              />
            </div>
          </section>

          <section className="v2-panel p-6">
            <div className="mb-5">
              <h2 className="text-3xl font-semibold text-slate-900 dark:text-white">Notifications</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Choose how much proactive guidance you want before departures, stops, or budget thresholds.
              </p>
            </div>
            <div className="space-y-4">
              <SettingRow
                icon={BellRing}
                label="Global notification switch"
                description="Pause or resume local reminder behavior quickly."
                right={<Switch checked={notifications} onCheckedChange={setNotifications} />}
              />
              <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-1 dark:border-white/10 dark:bg-slate-950/35">
                <NotificationPreferences />
              </div>
            </div>
          </section>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="space-y-6">
          <section className="v2-panel p-6">
            <div className="mb-5">
              <h2 className="text-3xl font-semibold text-slate-900 dark:text-white">Account and system</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Review privacy posture, localization, and product build information.
              </p>
            </div>
            <div className="space-y-4">
              <SettingRow
                icon={Shield}
                label="Privacy and security"
                description="Identity controls, data protection, and traveler trust settings."
                right={<ChevronRight className="h-4 w-4 text-slate-300" />}
              />
              <SettingRow
                icon={Globe}
                label="Language"
                description="English"
                right={<ChevronRight className="h-4 w-4 text-slate-300" />}
              />
              <SettingRow
                icon={Info}
                label="App version"
                description="Travel Explore v2 premium workspace powered by the current app integration layer."
              />
            </div>
          </section>

          <section className="v2-panel p-6">
            <div className="mb-5">
              <h2 className="text-3xl font-semibold text-slate-900 dark:text-white">Session controls</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Account exit points and destructive actions are grouped here intentionally.
              </p>
            </div>
            <div className="space-y-4">
              <Button
                onClick={() => travelExplore.auth.logout()}
                variant="outline"
                className="h-12 w-full justify-start rounded-2xl border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/15"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-12 w-full justify-start rounded-2xl border-red-200 bg-red-50 text-red-600 hover:bg-red-100 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200 dark:hover:bg-red-500/15"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete account
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Account?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete your account and all your journey data. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </section>
        </motion.div>
      </div>
    </div>
  );
}

